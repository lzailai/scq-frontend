// 字体按需加载：H5 只注入选中的那一种字体样式（远程开源字体，按 unicode-range 分片，用到才下载字形）；
// 小程序端不下载字体文件，改用系统字体族兜底（见 settings.js 的 FONTS.family）。
import { settings } from './settings.js'

const GF = 'https://fonts.googleapis.cn/css2?family='
const HREF = {
  // 朱雀仿宋托管在原项目公开站点（SIL OFL 1.1，按 unicode-range 分 129 片）
  fang: 'https://ttnan.github.io/yinshi/fonts/zhuque-fangsong/zhuque-fangsong.css',
  song: GF + 'Noto+Serif+SC:wght@400&display=swap',
  kai: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-regular.css',
  hei: GF + 'Noto+Sans+SC:wght@400&display=swap',
  xiaowei: GF + 'ZCOOL+XiaoWei&display=swap',
  mashan: GF + 'Ma+Shan+Zheng&display=swap',
  kuaile: GF + 'ZCOOL+KuaiLe&display=swap',
  longcang: GF + 'Long+Cang&display=swap',
}

const loaded = new Set()

export function loadFont(key) {
  // #ifdef H5
  if (typeof document === 'undefined' || !HREF[key]) return
  const id = 'scq-font-' + key
  if (document.getElementById(id) || loaded.has(key)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.id = id
  link.href = HREF[key]
  document.head.appendChild(link)
  loaded.add(key)
  // #endif
}

/** 设置页打开时给 8 个字体卡片载入预览字形（同样只下载卡片上用到的那几个字所在分片） */
export function loadPreviews() {
  // #ifdef H5
  Object.keys(HREF).forEach(loadFont)
  // #endif
}

export function initFonts() {
  loadFont(settings.font)
}
