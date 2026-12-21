// 注音引擎：pinyin-pro 出基础读音 → 课本读音修正 → 吟诵旧读。
// 读音修正采用「带上下文片段 + 方括号标记目标字」的匹配方式，
// 只有整段片段原样出现在诗句中才修正，避免误伤同字的其他用法。
// 该算法移植吟诗原项目 site/assets/js/reading.js，已在其生产环境验证。
import { pinyin } from 'pinyin-pro'

// 汉字判定：基本区 + 扩展 A + 兼容表意文字
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/u
// 虚缺号（原文缺字占位）：不注音、不朗读、不挖空。〇（líng）是真字，不算。
const MISS = /[\u25a0-\u25a2\u25ab\u25af\u25cb\u25ef\u25fb-\u25fd\u2395\u2610\u2b1a\u2b1c\ufffd]/u

// 句末标点：遇到即断句，标点归入前面那一句（保留原样）
const END_PUNCT = /[，。！？；：,.;!?:]/u

/**
 * 把诗库的「两句一行」拆成「一句一行」。
 * 诗库 lines 每元素可能是「上半句，下半句。」，按标点切分后一句一行、标点跟随。
 * @param {string[]} lines
 * @returns {string[]}
 */
export function splitLines(lines) {
  const out = []
  for (const line of lines || []) {
    const chars = Array.from(String(line))
    let cur = ''
    for (const ch of chars) {
      cur += ch
      if (END_PUNCT.test(ch)) {
        if (cur.trim()) out.push(cur)
        cur = ''
      }
    }
    if (cur.trim()) out.push(cur)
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
