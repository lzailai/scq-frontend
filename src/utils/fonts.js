// 本地自托管字体（H5）：
// 8 款开源字体的子集 woff2 打进包内（src/assets/fonts，由 scripts/subset-fonts.py 生成），
// 仅声明 @font-face，不加载任何外部域名资源；浏览器按页面实际用到的字体族按需下载对应文件。
// 小程序端不加载字体文件，改用系统字体族兜底（见 settings.js 的 FONTS.family）。
import { settings } from './settings.js'

let fontUrls = {}
// #ifdef H5
const files = import.meta.glob('../assets/fonts/*.woff2', { eager: true, query: '?url', import: 'default' })
Object.keys(files).forEach((path) => {
  const key = path.split('/').pop().replace(/\.woff2$/i, '')
  fontUrls[key] = files[path]
})
// #endif

// key → @font-face 字体族（与 settings.js FONTS.family 首项一致）
const FACES = {
  fang: 'Zhuque Fangsong',
  song: 'Noto Serif SC',
  kai: 'LXGW WenKai',
  hei: 'Noto Sans SC',
  xiaowei: 'ZCOOL XiaoWei',
  mashan: 'Ma Shan Zheng',
  kuaile: 'ZCOOL KuaiLe',
  longcang: 'Long Cang',
}

let injected = false

function ensureFaces() {
  // #ifdef H5
  if (injected || typeof document === 'undefined') return
  injected = true
  const css = Object.keys(FACES)
    .filter((key) => fontUrls[key])
    .map((key) => `@font-face{font-family:"${FACES[key]}";src:url("${fontUrls[key]}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`)
    .join('')
  const style = document.createElement('style')
  style.id = 'scq-fonts'
  style.textContent = css
  document.head.appendChild(style)
  // #endif
}

/** 注入本地 @font-face 声明（字形文件由浏览器在用到该字体族时才下载） */
export function loadFont() {
  ensureFaces()
}

/** 设置页 8 款字体卡片预览：声明已含全部字体，无需额外注入 */
export function loadPreviews() {
  ensureFaces()
}

export function initFonts() {
  loadFont(settings.font)
}
