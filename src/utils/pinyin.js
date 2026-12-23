// 注音引擎：pinyin-pro 出基础读音 → 课本读音修正 → 吟诵旧读。
// 读音修正采用「带上下文片段 + 方括号标记目标字」的匹配方式，
// 只有整段片段原样出现在诗句中才修正，避免误伤同字的其他用法。
// 该算法移植吟诗原项目 site/assets/js/reading.js，已在其生产环境验证。
import { pinyin } from 'pinyin-pro'

// 汉字判定：基本区 + 扩展 A + 兼容表意文字
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/u
// 虚缺号（原文缺字占位）：不注音、不朗读、不挖空。〇（líng）是真字，不算。
const MISS = /[\u25a0-\u25a2\u25ab\u25af\u25cb\u25ef\u25fb-\u25fd\u2395\u2610\u2b1a\u2b1c\ufffd]/u

// 分句标点（移植吟诗 render.js splitClauses）：
// 遇到闭合标点在后面断开，标点跟着前一句；连续标点不拆开；左括号前断开。
const CLOSE_PUNCT = /[，。！？；：、,.!?;:）」』》”’…—]/u
const OPEN_PUNCT = /[（「『《“‘]/u
const SPACE = /[\s\u3000]/u

/**
 * 把一条语义行按标点切成若干「分句」（不可再断的排版单元）。
 * 例：「山一程，水一程，」→ ['山一程，', '水一程，']；「床前明月光，疑是地上霜。」→ 两个分句。
 * @param {string} line
 * @returns {string[]}
 */
export function splitClauses(line) {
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

/**
 * 按注音格子切分句，返回每条分句的 [start, end) 下标区间（含标点）。
 * 用于读页按「语义行 → 分句 → 字」三层渲染。
 * @param {Array<{char:string,isHan:boolean}>} cells
 * @returns {number[][]}
 */
export function clauseRanges(cells) {
  const out = []
  let start = -1
  for (let i = 0; i < (cells || []).length; i++) {
    const c = cells[i]
    const ch = c.char || ''
    if (SPACE.test(ch)) {
      if (start >= 0) { out.push([start, i]); start = -1 }
      continue
    }
    if (OPEN_PUNCT.test(ch) && start >= 0 && cells.slice(start, i).some((x) => x.isHan)) {
      out.push([start, i])
      start = i
    }
    if (start < 0) start = i
    const next = cells[i + 1]
    if (CLOSE_PUNCT.test(ch) && !(next && CLOSE_PUNCT.test(next.char || ''))) {
      out.push([start, i + 1])
      start = -1
    }
  }
  if (start >= 0) out.push([start, cells.length])
  return out
}

/**
 * 兼容旧接口：把多行整体按标点拆成一句一条（声音文本/判平仄用，不用于排版）。
 * @param {string[]} lines
 * @returns {string[]}
 */
export function splitLines(lines) {
  const out = []
  for (const line of lines || []) {
    for (const cl of splitClauses(line)) {
      if (cl.trim()) out.push(cl)
    }
  }
  return out.length ? out : (lines ? lines.slice() : [])
}

// 编译后的修正表：{ ctx, at, r, note }
let FIX = { textbook: [], recite: [] }

/**
 * 载入读音修正表（从 data/readings.json 读入的对象）。
 * 每条形如 { p: '[少]小离家', r: 'shào', note: '回乡偶书：年少' }：
 * p 去掉方括号得到上下文 ctx，方括号位置 at 标出要修正的第几个字。
 */
export function loadFixes(json) {
  const compile = (list) => (list || []).map((e) => {
    const at = e.p.indexOf('[')
    const ctx = e.p.replace(/[[\]]/g, '')
    return { ctx, at: Array.from(e.p.slice(0, at)).length, r: e.r, note: e.note || '' }
  }).filter((e) => e.ctx && e.at >= 0)
  FIX = { textbook: compile(json.textbook), recite: compile(json.recite) }
}

// 一行诗的基础读音：批量注音失败时逐字兜底
function baseReadings(line) {
  const chars = Array.from(line)
  let arr = null
  try {
    arr = pinyin(line, { type: 'all', toneType: 'symbol', toneSandhi: false })
  } catch (e) {
    arr = null
  }
  if (!arr || arr.length !== chars.length) {
    arr = chars.map((ch) => HAN.test(ch)
      ? { pinyin: pinyin(ch, { toneType: 'symbol', toneSandhi: false }) }
      : { pinyin: '' })
  }
  return chars.map((ch, i) => ({
    char: ch,
    py: MISS.test(ch) ? '' : (HAN.test(ch) ? (arr[i].pinyin || '') : ''),
    isHan: HAN.test(ch),
    miss: MISS.test(ch),
  }))
}

// 在 cells 上套用一套修正：遍历片段在行中的每个出现位置，定位目标字
function applyFixes(cells, line, list, set) {
  for (const f of list) {
    let from = 0
    let idx
    while ((idx = line.indexOf(f.ctx, from)) !== -1) {
      const ci = Array.from(line.slice(0, idx)).length + f.at
      if (cells[ci] && cells[ci].isHan) {
        cells[ci].py = f.r
        cells[ci].fix = { set, note: f.note, r: f.r }
      }
      from = idx + 1
    }
  }
}

/**
 * 给一行诗注音，返回 [{ char, py, isHan, miss?, fix? }]。
 * opts: { textbook:boolean, recite:boolean }
 */
export function annotateLine(line, opts = { textbook: true, recite: false }) {
  const cells = baseReadings(line)
  if (opts.textbook) applyFixes(cells, line, FIX.textbook, 'textbook')
  if (opts.recite) applyFixes(cells, line, FIX.recite, 'recite')
  return cells
}

/**
 * 给整首诗注音，返回兼容首页的结构：
 * { title, author, dynasty, lines: [[{char, py, isHan}]] }
 */
export function annotatePoem(poem, opts = { textbook: true, recite: false }) {
  return {
    title: poem.t,
    author: poem.a,
    dynasty: poem.d,
    isTextbook: !!poem.tb,
    lines: poem.lines.map((line) => annotateLine(line, opts)),
  }
}
