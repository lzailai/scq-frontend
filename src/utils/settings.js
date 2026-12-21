// 全局设置：默认值 + 本地持久化 + 响应式共享。
// 页面 import settings 后直接读字段；修改任一字段会自动写入 uni.setStorageSync。
import { reactive, watch } from 'vue'

const KEY = 'scq_settings'

export const DEFAULTS = {
  font: 'fang',
  paper: 'xuan',
  paperImage: '',
  fontSize: 'mid',
  pinyinSize: 'mid',
  lineSpacing: 'mid',
  traditional: false,
  verticalDir: 'rtl',
  textbookFix: true,
  reciteOld: false,
  pingze: false,
}

// 8 款字体：name 名称、note 出处、family 字体栈（H5 远程字体在 T2 按需注入；小程序用系统字体兜底）
export const FONTS = [
  { key: 'fang', name: '仿宋', note: '朱雀仿宋', family: '"Zhuque Fangsong", "STFangsong", "FangSong", serif' },
  { key: 'song', name: '宋体', note: '思源宋体', family: '"Noto Serif SC", "Songti SC", "STSong", serif' },
  { key: 'kai', name: '楷体', note: '霞鹜文楷', family: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif' },
  { key: 'hei', name: '黑体', note: '思源黑体', family: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif' },
  { key: 'xiaowei', name: '小薇', note: '站酷小薇', family: '"ZCOOL XiaoWei", "Songti SC", serif' },
  { key: 'mashan', name: '毛笔', note: '马善政楷书', family: '"Ma Shan Zheng", "Kaiti SC", serif' },
  { key: 'kuaile', name: '快乐', note: '站酷快乐', family: '"ZCOOL KuaiLe", "PingFang SC", sans-serif' },
  { key: 'longcang', name: '行书', note: '龙藏体', family: '"Long Cang", "Kaiti SC", serif' },
]

// 8 套纸面：文字色、注音色、边线色、卡片底色、页面底色（夜读为深色）
export const PAPERS = [
  { key: 'xuan', name: '宣纸', label: '宣纸', bg: '#fffdf7', page: '#f6f2e9', ink: '#2b2622', sub: '#8b8275', line: '#e8ddc9' },
  { key: 'sujian', name: '素笺', label: '素笺', bg: '#f7f8f3', page: '#eef1ea', ink: '#2b322a', sub: '#7d8a7b', line: '#d8dfd2' },
  { key: 'zhujian', name: '竹简', label: '竹简', bg: '#eef0dc', page: '#e3e6cc', ink: '#3d4329', sub: '#7c855a', line: '#c9d0a8' },
  { key: 'juanben', name: '绢本', label: '绢本', bg: '#f7efdf', page: '#ede2cd', ink: '#43362a', sub: '#8d7a63', line: '#dcc9a8' },
  { key: 'qinghua', name: '青花', label: '青花', bg: '#f4f7fa', page: '#e8eef5', ink: '#27384b', sub: '#71859a', line: '#ccd9e6' },
  { key: 'yedu', name: '夜读', label: '夜读', bg: '#252b2e', page: '#1b2023', ink: '#e9e2d2', sub: '#a8a69e', line: '#414a4d' },
  { key: 'xinjian', name: '信笺', label: '信笺', bg: '#fff9fa', page: '#f9eef0', ink: '#3b2c30', sub: '#9a8186', line: '#e8d4d8' },
  { key: 'custom', name: '自定义', label: '自定义', bg: '#fffdf7', page: '#f6f2e9', ink: '#2b2622', sub: '#8b8275', line: '#e8ddc9' },
]

function load() {
  try {
    const saved = uni.getStorageSync(KEY)
    if (saved && typeof saved === 'object') return Object.assign({}, DEFAULTS, saved)
  } catch (e) { /* ignore */ }
  return Object.assign({}, DEFAULTS)
}

export const settings = reactive(load())

watch(settings, (v) => {
  try { uni.setStorageSync(KEY, JSON.parse(JSON.stringify(v))) } catch (e) { /* ignore */ }
}, { deep: true })

export function resetSettings() {
  Object.assign(settings, DEFAULTS)
  settings.paperImage = ''
  try { uni.removeStorageSync(KEY) } catch (e) { /* ignore */ }
}

export function fontFamily() {
  const f = FONTS.find((x) => x.key === settings.font)
  return f ? f.family : FONTS[0].family
}

export function paperTheme() {
  return PAPERS.find((p) => p.key === settings.paper) || PAPERS[0]
}

// 字号档位系数：读页/首页基准字号 × 系数
export const FONT_SCALE = { small: 0.85, mid: 1, large: 1.18, huge: 1.38 }
export const PY_SCALE = { small: 0.82, mid: 1, large: 1.25 }
export const SPACE_SCALE = { tight: 0.6, mid: 1, loose: 1.6 }
