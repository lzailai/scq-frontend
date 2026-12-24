// 分享卡统一绘制逻辑：H5 原生 canvas 与小程序 canvas 2d 共用。
// 逻辑坐标系 540×720，按 2 倍输出 1080×1440（3:4）。
// 复刻「分享卡」视觉：居中标题 / 朝代作者 / 正文 / 右下印章，不含左下信息条与拼音、竖排切换。
import { display } from './zh.js'
import { splitClauses } from './pinyin.js'

export const SHARE_LOGICAL_W = 540
export const SHARE_LOGICAL_H = 720
export const SHARE_SCALE = 2
export const SHARE_PIXEL_W = SHARE_LOGICAL_W * SHARE_SCALE
export const SHARE_PIXEL_H = SHARE_LOGICAL_H * SHARE_SCALE

const CARD = { x: 36, y: 36, w: 468, h: 648 }
const INNER = { x: 46, y: 46, w: 448, h: 628 }

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// 分行双模式：element 按数据一行（一元素一行）；flow 按分句自动折行
export function shareRows(poem, lineMode) {
  const lines = (poem && poem.lines) || []
  if (lineMode !== 'flow') return lines.slice()
  const maxW = 380
  const rows = []
  lines.forEach((line) => {
    const clauses = splitClauses(line)
    let cur = ''
    clauses.forEach((cl) => {
      const next = cur + cl
      if (cur && (Array.from(display(next)).length * 46 > maxW)) {
        rows.push(cur)
        cur = cl
      } else {
        cur = next
      }
    })
    if (cur) rows.push(cur)
  })
  return rows
}

function layoutText(poem, lineMode, fontFamily) {
  const rows = shareRows(poem, lineMode)
  const maxLen = Math.max(1, ...rows.map((r) => Array.from(display(r)).length))
  const maxW = 400
  const maxH = 340
  // 字号同时受最长行宽与总行数限制，保证长诗也不溢出内框
  let font = Math.min(52, Math.floor(maxW / maxLen))
  font = Math.max(20, font)
  const gap = Math.round(font * 0.44)
  while (rows.length > 1 && rows.length * font + (rows.length - 1) * gap > maxH && font > 20) {
    font -= 1
  }
  const step = font + Math.round(font * 0.44)
  const blockH = rows.length * font + (rows.length - 1) * Math.round(font * 0.44)
  const top = 246 + Math.max(0, (320 - blockH) / 2)
  return { rows, font, step, top, fontFamily }
}

/**
 * 在已 scale(SHARE_SCALE) 的 2D 上下文上绘制分享卡。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{t,a,d,type,lines}} poem
 * @param {{fontFamily:string,lineMode:string,paper?:object}} opts
 */
export function drawShareCard(ctx, poem, opts = {}) {
  const paper = opts.paper || { page: '#f7f3e8', bg: '#fffdf7', ink: '#2b2622', sub: '#8b8275', line: '#e8ddc9' }
  const fontFamily = opts.fontFamily || 'serif'
  const W = SHARE_LOGICAL_W
  const H = SHARE_LOGICAL_H

  ctx.save()
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = paper.page
  ctx.fillRect(0, 0, W, H)

  // 卡片纸面 + 细内框（方角，与参考图一致）
  ctx.fillStyle = paper.bg
  ctx.strokeStyle = paper.line
  ctx.lineWidth = 1
  ctx.fillRect(CARD.x, CARD.y, CARD.w, CARD.h)
  ctx.strokeRect(CARD.x + 0.5, CARD.y + 0.5, CARD.w - 1, CARD.h - 1)
  ctx.strokeStyle = '#e6dcc8'
  ctx.lineWidth = 1
  ctx.strokeRect(INNER.x + 0.5, INNER.y + 0.5, INNER.w - 1, INNER.h - 1)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // 标题
  ctx.fillStyle = paper.ink
  ctx.font = `44px ${fontFamily}`
  ctx.fillText(display(poem.t || ''), W / 2, 152)

  // 朝代作者
  ctx.fillStyle = paper.sub
  ctx.font = '17px sans-serif'
  ctx.fillText(`〔${poem.d || ''}〕${display(poem.a || '')}`, W / 2, 196)

  // 正文：居中排布
  const text = layoutText(poem, opts.lineMode, fontFamily)
  ctx.fillStyle = paper.ink
  ctx.font = `${text.font}px ${fontFamily}`
  text.rows.forEach((row, i) => {
    ctx.fillText(display(row), W / 2, text.top + text.font + i * text.step)
  })

  // 右下角品牌印章：诗词曲自有的「诗 / 词 / 曲」红印
  const seal = 44
  const sx = INNER.x + INNER.w - seal - 14
  const sy = INNER.y + INNER.h - seal - 14
  ctx.fillStyle = '#b5352a'
  roundRectPath(ctx, sx, sy, seal, seal, 6)
  ctx.fill()
  ctx.strokeStyle = '#fbf3ec'
  ctx.lineWidth = 1.5
  roundRectPath(ctx, sx + 4, sy + 4, seal - 8, seal - 8, 4)
  ctx.stroke()
  ctx.fillStyle = '#fbf3ec'
  ctx.font = 'bold 24px serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(display((poem.type || '诗').slice(0, 1)), sx + seal / 2, sy + seal / 2 + 1)

  ctx.restore()
}
