#!/usr/bin/env node
// 把 Markdown 里的 mermaid mindmap 代码块转成 notes.json 的 map 字段。
// 解析规则与 src/utils/mindmap.js 的 parseMermaid 保持一致。
//
// 用法：
//   node scripts/md2mind.mjs 静夜思.md                        # 只打印 JSON
//   node scripts/md2mind.mjs 静夜思.md --write                # 按 root 自动匹配 notes.json 里的诗目并写入
//   node scripts/md2mind.mjs 静夜思.md --key "静夜思|李白" --write
//   node scripts/md2mind.mjs 静夜思.md --notes 路径/notes.json --write
//
// 生成结构：
//   { "root": "静夜思", "branches": [ { "name": "全诗", "items": ["床前明月光", ...] } ] }

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_NOTES = path.join(ROOT, 'src/data/notes.json')

function cleanLabel(raw) {
  let s = String(raw || '').trim()
  s = s.replace(/::icon\([^)]*\)/g, '').replace(/:::.*$/, '').trim()
  if (!s) return ''
  const patterns = [
    /^(?:[\w-]+\s*)?\(\((.+)\)\)$/,
    /^(?:[\w-]+\s*)?\{\{(.+)\}\}$/,
    /^(?:[\w-]+\s*)?\((.+)\)$/,
    /^(?:[\w-]+\s*)?\[(.+)\]$/,
    /^(?:[\w-]+\s*)?\)\)(.+)\(\($/,
    /^(?:[\w-]+\s*)?\)(.+)\($/,
  ]
  for (const re of patterns) {
    const m = s.match(re)
    if (m) return m[1].trim()
  }
  return s
}

function parseMermaid(source) {
  const text = String(source || '').replace(/\r/g, '')
  const rows = []
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || /^mindmap$/i.test(t) || t.startsWith('%%') || t.startsWith('```')) continue
    const indent = (line.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '  ').length
    const label = cleanLabel(t)
    if (label) rows.push({ indent, label })
  }
  if (!rows.length) return null

  const top = { label: '', indent: -1, children: [] }
  const stack = [top]
  for (const r of rows) {
    while (stack.length > 1 && r.indent <= stack[stack.length - 1].indent) stack.pop()
    const node = { label: r.label, indent: r.indent, children: [] }
    stack[stack.length - 1].children.push(node)
    stack.push(node)
  }
  const roots = top.children
  if (!roots.length) return null
  const root = roots[0]
  if (roots.length > 1) roots.slice(1).forEach((n) => root.children.push(n))

  const branches = root.children.map((b) => {
    const items = []
    const walk = (n) => {
      if (!n.children.length) {
        items.push(n.label)
        return
      }
      n.children.forEach(walk)
    }
    b.children.forEach(walk)
    return { name: b.label, items }
  })
  return { root: root.label, branches }
}

function fail(msg) {
  console.error('错误：' + msg)
  process.exit(1)
}

const args = process.argv.slice(2)
let file = ''
let notesPath = DEFAULT_NOTES
let key = ''
let write = false
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--write') write = true
  else if (a === '--key') key = args[++i] || ''
  else if (a === '--notes') notesPath = path.resolve(args[++i] || '')
  else if (a === '--help' || a === '-h') {
    console.log('用法：node scripts/md2mind.mjs <输入.md> [--write] [--key "诗名|作者"] [--notes notes.json]')
    process.exit(0)
  } else if (!file) file = a
}
if (!file) fail('缺少输入的 md 文件。用法：node scripts/md2mind.mjs <输入.md> [--write] [--key "诗名|作者"]')
if (!fs.existsSync(file)) fail('找不到文件：' + file)

const md = fs.readFileSync(file, 'utf8')
const block = md.match(/```mermaid[^\n]*\r?\n([\s\S]*?)```/i)
if (!block) fail('文件里没有 ```mermaid 代码块')
if (!/^\s*mindmap\b/im.test(block[1])) fail('mermaid 代码块不是 mindmap 类型')
const parsed = parseMermaid(block[1])
if (!parsed || !parsed.root) fail('mermaid mindmap 解析失败')

if (!write) {
  console.log(JSON.stringify(parsed, null, 2))
  process.exit(0)
}

const notesRaw = JSON.parse(fs.readFileSync(notesPath, 'utf8'))
const notes = notesRaw.notes || notesRaw
if (!notes || typeof notes !== 'object') fail('notes.json 结构不正确')
if (!key) {
  key =
    Object.keys(notes).find((k) => k === parsed.root) ||
    Object.keys(notes).find((k) => k.startsWith(parsed.root + '|')) ||
    ''
}
if (!key || !notes[key]) {
  fail('notes.json 中找不到对应诗目，请用 --key 指定（如 --key "静夜思|李白"）')
}
notes[key].map = parsed
// 与仓库现有文件保持同样的紧凑 JSON 格式
fs.writeFileSync(notesPath, JSON.stringify(notesRaw), 'utf8')
console.log(`已写入 ${path.relative(ROOT, notesPath)} → ${key} 的 map 字段（${parsed.branches.length} 个分支）`)
