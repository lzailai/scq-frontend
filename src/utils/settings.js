// 全局设置：默认值 + 本地持久化 + 响应式共享。
// 页面 import settings 后直接读字段；修改任一字段会自动写入 uni.setStorageSync。
import { reactive, watch } from 'vue'

const KEY = 'scq_settings'

export const DEFAULTS = {
  font: 'fang',
  paper: 'follow',        // 诗卡：默认跟随界面主题；选具体纸面则独立覆盖
  paperImage: '',         // 诗卡自定义背景图（仅 custom 纸面用）
  uiTheme: 'xuan',        // 界面主题：xuan 白天 / yedu 夜读，作用于全局（除诗卡外）
  uiPaperImage: '',       // 界面背景图（全局铺底）
  fontSize: 'mid',
  pinyinSize: 'mid',
  lineSpacing: 'mid',
  readSpeed: 'normal',    // 朗读语速：slow / normal / fast
  traditional: false,
  lineMode: 'element',    // 分行方式：element 按数据一行（一元素一行）/ flow 自动折行（按最长分句定字号）
  verticalDir: 'rtl',
  textbookFix: true,
  reciteOld: false,
  pingze: false,
}

// 8 款字体：name 名称、note 出处、family 字体栈（H5 用包内自托管子集字体，见 fonts.js；小程序用系统字体兜底）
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
    if (saved && typeof saved === 'object') {
      // 旧版本 paper=xuan/yedu 迁移：这两项已移入「界面主题」
      if (saved.paper === 'yedu') { saved.uiTheme = 'yedu'; saved.paper = 'follow' }
      else if (saved.paper === 'xuan') { saved.paper = 'follow' }
      // 曾短暂持久化过读页排版，现已取消：竖排方向只是预设，排版由读/背/默页手动切换
      delete saved.layout
      return Object.assign({}, DEFAULTS, saved)
    }
  } catch (e) { /* ignore */ }
  return Object.assign({}, DEFAULTS)
}

export const settings = reactive(load())

watch(settings, (v) => {
  try { uni.setStorageSync(KEY, JSON.parse(JSON.stringify(v))) } catch (e) { /* ignore */ }
}, { deep: true })

// 「恢复默认」只重置诗词曲内容相关设置（字体 / 纸面 / 字号 / 拼音 / 行距 / 简繁 / 分行 / 竖排 / 读音）；
// 界面主题与界面背景图属于全局布局外观，保持用户当前选择，不随内容重置。
const CONTENT_KEYS = ['font', 'paper', 'paperImage', 'fontSize', 'pinyinSize', 'lineSpacing', 'readSpeed', 'traditional', 'lineMode', 'verticalDir', 'textbookFix', 'reciteOld', 'pingze']

export function resetSettings() {
  CONTENT_KEYS.forEach((k) => { settings[k] = DEFAULTS[k] })
}

export function fontFamily() {
  const f = FONTS.find((x) => x.key === settings.font)
  return f ? f.family : FONTS[0].family
}

// 界面主题选项：宣纸（白天）/ 夜读（夜间），作用于全局（除诗卡外）
export const UI_THEMES = PAPERS.filter((p) => p.key === 'xuan' || p.key === 'yedu')

export function uiTheme() {
  return UI_THEMES.find((p) => p.key === settings.uiTheme) || UI_THEMES[0]
}

// 诗卡主题：paper 为 follow（默认）时跟随界面主题；选了具体纸面则用独立纸面，不被界面覆盖
export function paperTheme() {
  if (settings.paper === 'follow') return uiTheme()
  return PAPERS.find((p) => p.key === settings.paper) || uiTheme()
}

// 界面背景样式：主题底色 + 可选的本机背景图（铺在页面最底层，不影响诗卡）
export function uiPageStyle() {
  const t = uiTheme()
  const style = { backgroundColor: t.page }
  if (settings.uiPaperImage) {
    style.backgroundImage = `url(${settings.uiPaperImage})`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
    style.backgroundRepeat = 'no-repeat'
    style.backgroundAttachment = 'fixed'
  }
  return style
}

// 控件主题变量：让学段标签、搜索框/结果卡、分段选择器等非诗卡控件跟随界面主题。
// 白天取值与现状完全一致，夜读取深色系，避免深色页面里出现浅色控件孤岛。
export function uiCtrlVars() {
  const dark = settings.uiTheme === 'yedu'
  return {
    '--scq-ctrl-track': dark ? '#2f3639' : '#efe9dc',   // 分段轨道/标签容器底
    '--scq-ctrl-bg': dark ? '#252b2e' : '#fffdf7',      // 控件/卡片底
    '--scq-ctrl-line': dark ? '#414a4d' : '#e8ddc9',    // 控件边线
    '--scq-ctrl-ink': dark ? '#e9e2d2' : '#2b2622',     // 主文字
    '--scq-ctrl-sub': dark ? '#a8a69e' : '#8b8275',     // 次要文字
    '--scq-ctrl-active': dark ? '#b5352a' : '#3a3531',  // 首页学段选中底
    '--scq-ctrl-sel-bg': dark ? '#3d464a' : '#fffdf7',  // 分段选中项底
    '--scq-ctrl-sel-fg': dark ? '#f2e9d9' : '#b5352a',  // 分段选中项文字
    '--scq-ctrl-accent': dark ? '#e5665a' : '#b5352a',  // 强调红
    '--scq-ctrl-chip': dark ? '#333a3d' : '#eee7d8',    // 小圆底（清除按钮）
    '--scq-ctrl-off': dark ? '#4a5256' : '#d9d3c8',     // 开关关闭轨道
    '--scq-ctrl-cur-bg': dark ? '#6b463f' : '#e8c9c2',  // 默写当前空格高亮底
    '--scq-ctrl-cur-fg': dark ? '#fbf3e6' : '#2b2622',  // 默写当前空格高亮字
  }
}

// 同步微信原生导航栏配色到当前界面主题（顶部导航也属于「界面主题」范围）
export function applyNavBar() {
  // #ifdef MP-WEIXIN
  try {
    uni.setNavigationBarColor({
      frontColor: settings.uiTheme === 'yedu' ? '#ffffff' : '#000000',
      backgroundColor: uiTheme().page,
      animation: { duration: 0, timingFunc: 'linear' },
    })
  } catch (e) { /* ignore */ }
  // #endif
}

// 字号档位系数：读页/首页基准字号 × 系数
export const FONT_SCALE = { small: 0.85, mid: 1, large: 1.18, huge: 1.38 }
export const PY_SCALE = { small: 0.82, mid: 1, large: 1.25 }
export const SPACE_SCALE = { tight: 0.6, mid: 1, loose: 1.6 }
