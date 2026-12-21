// 搜索引擎：移植吟诗原项目 site/assets/js/main.js 的 localSearch 打分算法。
// 匹配维度：诗名全等100 > 诗名包含80 > 作者全等60 > 作者包含50 > 诗句包含40。
// 简繁归一、去标点；高亮用「片段数组」返回（小程序不支持 <mark>，由页面分段渲染）。

const HAN = /[\u3400-\u9fff\uf900-\ufaff]/u
const PUNCT = /[\s，。！？、；：,.!?]/g

// 常见繁→简映射（覆盖诗词高频字；输入简体时恒等，不影响主流程）
const T2S_MAP = {
  '國': '国', '學': '学', '書': '书', '詩': '诗', '詞': '词', '風': '风', '雲': '云',
  '鳥': '鸟', '馬': '马', '龍': '龙', '鳳': '凤', '陽': '阳', '陰': '阴', '時': '时',
  '後': '后', '來': '来', '歲': '岁', '歸': '归', '鄉': '乡', '門': '门', '樓': '楼',
  '臺': '台', '閣': '阁', '橋': '桥', '遠': '远', '長': '长', '輕': '轻', '聲': '声',
  '語': '语', '讀': '读', '寫': '写', '聽': '听', '見': '见', '觀': '观', '飛': '飞',
  '遊': '游', '飲': '饮', '夢': '梦', '愛': '爱', '懷': '怀', '憶': '忆', '無': '无',
  '為': '为', '與': '与', '對': '对', '錯': '错', '問': '问', '過': '过', '還': '还',
  '這': '这', '裡': '里', '個': '个', '們': '们', '麼': '么', '綠': '绿',
  '紅': '红', '黃': '黄', '蘭': '兰', '葉': '叶', '樹': '树', '溫': '温', '涼': '凉',
  '淨': '净', '濁': '浊', '淺': '浅', '寵': '宠', '驚': '惊', '憐': '怜', '淚': '泪',
  '曉': '晓', '爐': '炉', '煙': '烟', '園': '园', '遙': '遥', '獨': '独', '燭': '烛',
  '殘': '残', '階': '阶', '積': '积', '滿': '满', '漢': '汉', '麗': '丽', '難': '难',
  '東': '东', '兩': '两', '雙': '双', '數': '数', '點': '点', '萬': '万', '億': '亿',
  '幾': '几', '處': '处', '間': '间',
}
function toSimp(s) {
  return Array.from(String(s == null ? '' : s)).map((c) => T2S_MAP[c] || c).join('')
}
function hanOnly(s) {
  return Array.from(String(s == null ? '' : s)).filter((c) => HAN.test(c)).join('')
}
function baseTitle(t) {
  return String(t == null ? '' : t).replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '')
}
function stripPunct(s) {
  return String(s == null ? '' : s).replace(PUNCT, '')
}

/**
 * 把一段文本按关键词切成片段，只高亮第一次出现。
 * @returns [{ text, hit }]，hit=true 的片段需在页面渲染为红色高亮
 */
export function highlightParts(text, q) {
  const raw = String(text == null ? '' : text)
  const k = hanOnly(q) || stripPunct(q)
  if (!k) return [{ text: raw, hit: false }]
  const i = raw.indexOf(k)
  if (i < 0) return [{ text: raw, hit: false }]
  return [
    { text: raw.slice(0, i), hit: false },
    { text: raw.slice(i, i + k.length), hit: true },
    { text: raw.slice(i + k.length), hit: false },
  ].filter((p) => p.text.length)
}

// 含关键词的那一句，没有则取首句
function firstLineWith(lines, q) {
  const k = hanOnly(q)
  const arr = lines || []
  return (k && arr.find((l) => hanOnly(l).includes(k))) || arr[0] || ''
}

/**
 * 搜索诗库。
 * @param {string} query 用户输入
 * @param {Array} poems 诗库数组（每项 {t,a,d,lines,...}）
 * @returns 结果数组 { score, poem, key, titleParts, authorParts, dynasty, lineText, lineParts }
 */
export function searchPoems(query, poems) {
  const k = toSimp(query).replace(PUNCT, '')
  if (!k) return []
  const hk = hanOnly(k)
  const hits = []
  ;(poems || []).forEach((p) => {
    const title = toSimp(p.t || '')
    const author = toSimp(p.a || '')
    const text = toSimp((p.lines || []).join(''))
    let score = 0
    if (title === k || baseTitle(title) === k) score = 100
    else if (title.includes(k)) score = 80
    else if (author === k) score = 60
    else if (author.includes(k)) score = 50
    else if (hk && hanOnly(text).includes(hk)) score = 40
    if (!score) return
    const line = firstLineWith(p.lines || [], k)
    hits.push({
      score,
      poem: p,
      key: `${p.t}|${p.a}`,
      titleParts: highlightParts(p.t || '', k),
      authorParts: highlightParts(p.a || '', k),
      dynasty: p.d || '',
      lineText: line,
      lineParts: highlightParts(line, k),
    })
  })
  // 去重：诗名+作者相同视为同一首（诗库含异文/重复收录，如《静夜思》两个版本），
  // 只保留一条；同分时课本版（tb）优先。
  const seen = new Map()
  const out = []
  hits.sort((a, b) => b.score - a.score).forEach((h) => {
    const key = baseTitle(h.poem.t || '') + '|' + (h.poem.a || '')
    if (!seen.has(key)) {
      seen.set(key, out.length)
      out.push(h)
      return
    }
    const idx = seen.get(key)
    if (h.poem.tb && !out[idx].poem.tb) out[idx] = h
  })
  return out
}
