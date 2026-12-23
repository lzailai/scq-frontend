// uni-app H5 会把所有页面的 <style> 全局注入；小程序 WXSS 不支持属性选择器，
// 因此不能用 <style scoped> 隔离。此脚本检查跨 .vue 文件重复定义的类名，
// 避免后加载页面的通用类名（如 .seal / .seg-item）覆盖先加载页面。
// 用法：npm run check:css
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.cwd(), 'src')
// 仅作为状态修饰后缀出现、且始终带父级前缀的类名，不算全局冲突
const MODIFIER_ALLOWLIST = new Set(['on', 'active', 'nowrap'])

function walk(dir) {
  const out = []
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, out)
    else if (name.endsWith('.vue')) out.push(full)
  }
  return out
}

const owners = new Map()
for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8')
  const match = src.match(/<style[^>]*>([\s\S]*?)<\/style>/)
  if (!match) continue
  const css = match[1].replace(/\/\*[\s\S]*?\*\//g, '')
  const classes = new Set()
  const re = /\.([a-zA-Z_-][\w-]*)/g
  let m
  while ((m = re.exec(css))) classes.add(m[1])
  for (const cls of classes) {
    if (MODIFIER_ALLOWLIST.has(cls)) continue
    if (!owners.has(cls)) owners.set(cls, [])
    owners.get(cls).push(path.relative(process.cwd(), file).replace(/\\/g, '/'))
  }
}

const conflicts = [...owners].filter(([, files]) => files.length > 1)
if (conflicts.length) {
  console.error('发现跨页面全局类名冲突（请给页面专属类名加前缀）：')
  for (const [cls, files] of conflicts) console.error(`  .${cls} -> ${files.join(', ')}`)
  process.exit(1)
}
console.log('CSS 类名隔离检查通过：无跨页面全局冲突')
