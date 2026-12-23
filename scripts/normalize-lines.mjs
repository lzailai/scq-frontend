// 把诗库 poems.json 的 lines 规整为「一个元素 = 屏幕上一行」。
// 规则（幂等，可重复运行）：
//   1. 每条元素先按标点切成「分句」（与 src/utils/pinyin.js splitClauses 同规则）；
//   2. 五言/七言等长对句（2 个分句、字数相等且为 5 或 7）→ 拆成一句一个元素；
//   3. 其余元素字符数 ≤ MAX_CHARS 保持原样（词句一行、三言/四言句、短句并排都不动）；
//   4. 超过 MAX_CHARS 的元素 → 按分句贪心合并到 ≤ MAX_CHARS 的若干行（单分句本身超长则独占一行）。
//
// 用法：
//   node scripts/normalize-lines.mjs           # 只打印统计与抽样，不写文件
//   node scripts/normalize-lines.mjs --write   # 写回 src/data/poems.json
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_CHARS = 10
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FILE = path.join(ROOT, 'src/data/poems.json')

const CLOSE_PUNCT = /[，。！？；：、,.!?;:）」』》”’…—]/u
const OPEN_PUNCT = /[（「『《“‘]/u
const SPACE = /[\s\u3000]/u
const HAN = /[\u3400-\u9fff]/

// 与 pinyin.js splitClauses 保持一致的轻量实现（脚本不依赖项目源码）
function splitClauses(line) {
  const chars = Array.from(String(line || ''))
  const out = []
  let cur = []
  const hasHan = () => cur.some((ch) => HAN.test(ch))
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (SPACE.test(ch)) {
      if (cur.length) { out.push(cur.join('')); cur = [] }
      continue
    }
    if (OPEN_PUNCT.test(ch) && cur.length && hasHan()) {
      out.push(cur.join(''))
      cur = []
    }
    cur.push(ch)
    const next = chars[i + 1]
    if (CLOSE_PUNCT.test(ch) && !(next && CLOSE_PUNCT.test(next))) {
      out.push(cur.join(''))
      cur = []
    }
  }
  if (cur.length) out.push(cur.join(''))
  return out
}

const len = (s) => Array.from(s).length
const hanLen = (s) => Array.from(s).filter((ch) => HAN.test(ch)).length

// 一条数据行 → 若干展示行
function normalizeLine(line) {
  const text = String(line || '').trim()
  if (!text) return []
  const clauses = splitClauses(text).filter((c) => c.trim())
  if (!clauses.length) return [text]
  // 五言/七言等长对句：一句一行
  if (clauses.length === 2) {
    const a = hanLen(clauses[0])
    const b = hanLen(clauses[1])
    if (a === b && (a === 5 || a === 7) && clauses.every((c) => /[，。！？；：、]$/.test(c))) {
      return clauses
    }
  }
  if (len(text) <= MAX_CHARS) return [text]
  // 超长行：按分句贪心合并到 ≤ MAX_CHARS
  const out = []
  let cur = ''
  for (const cl of clauses) {
    if (!cur) { cur = cl; continue }
    if (len(cur) + len(cl) <= MAX_CHARS) cur += cl
    else { out.push(cur); cur = cl }
  }
  if (cur) out.push(cur)
  return out
}

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'))
const poems = Array.isArray(data) ? data : data.poems
const before = poems.reduce((n, p) => n + (p.lines ? p.lines.length : 0), 0)
let changed = 0
const samples = {}
const LONG = ['静夜思', '敕勒歌', '长相思', '天净沙·秋思', '观沧海', '次北固山下', '将进酒', '蜀道难', '咏鹅']
for (const p of poems) {
  if (!Array.isArray(p.lines)) continue
  const next = []
  p.lines.forEach((l) => normalizeLine(l).forEach((x) => next.push(x)))
  if (next.join('|') !== p.lines.join('|')) changed += 1
  p.lines = next
  if (LONG.includes(p.t) && !samples[p.t]) samples[p.t] = p.lines.slice(0, 10)
}
const after = poems.reduce((n, p) => n + p.lines.length, 0)
const maxAfter = poems.reduce(
  (m, p) => Math.max(m, ...p.lines.map((l) => Array.from(l).length)),
  0
)
const overMax = poems.reduce((n, p) => n + p.lines.filter((l) => Array.from(l).length > MAX_CHARS).length, 0)

console.log(`诗数 ${poems.length} | 元素 ${before} → ${after} | 变动诗目 ${changed} | 最长元素 ${maxAfter} 字 | 超 ${MAX_CHARS} 字元素 ${overMax} 条`)
for (const [t, lines] of Object.entries(samples)) console.log(`  ${t}:`, JSON.stringify(lines))

if (process.argv.includes('--write')) {
  const out = JSON.stringify(data, null, 2)
  fs.writeFileSync(FILE, out, 'utf8')
  console.log('written', FILE)
}
