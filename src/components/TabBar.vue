<template>
  <view class="tabbar" :style="barStyle">
    <view
      v-for="(item, i) in tabs"
      :key="item.path"
      class="tab-item"
      :class="{ active: current === i }"
      @tap="switchTab(item, i)"
    >
      <view class="tab-icon">
        <image class="tab-icon-img" :src="iconSrc(item.key, current === i)" mode="aspectFit" />
      </view>
      <text class="tab-label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script>
import { settings, uiTheme } from '../utils/settings.js'

// 自定义底部导航：主动切换页面，避免依赖原生 tabBar 的图片资源。
const TABS = [
  { key: 'today', path: '/pages/index/index', label: '今日' },
  { key: 'list', path: '/pages/list/list', label: '诗单' },
  { key: 'search', path: '/pages/search/search', label: '搜索' },
  { key: 'mine', path: '/pages/mine/mine', label: '我的' },
  { key: 'settings', path: '/pages/settings/settings', label: '设置' },
]

// 统一线性图标（内联 SVG，无外部资源）。
// 各图标按自身几何范围微调 viewBox 与 stroke-width，使最终渲染的墨迹尺寸（约 38px@2x）
// 和线宽完全一致，避免齿轮偏大、搜索/我的偏小。
const ICONS = {
  today: {
    vb: '0 0 24 24',
    sw: 1.8,
    body: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.8v2.2M12 19v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.8 12H5M19 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
  },
  list: {
    vb: '0 0 24 24',
    sw: 1.8,
    body: '<rect x="3.5" y="3" width="17" height="18" rx="2"/><path d="M7.5 8.5h9M7.5 12h9M7.5 15.5h5.5"/>',
  },
  search: {
    vb: '1.25 1.25 21.5 21.5',
    sw: 1.61,
    body: '<circle cx="11" cy="11" r="7"/><path d="M16 16l4.8 4.8"/>',
  },
  mine: {
    vb: '1.25 1.25 21.5 21.5',
    sw: 1.61,
    body: '<circle cx="12" cy="7.6" r="4.2"/><path d="M3.5 20c0-4.2 3.8-6.8 8.5-6.8s8.5 2.6 8.5 6.8"/>',
  },
  settings: {
    vb: '-1.9 -1.9 27.8 27.8',
    sw: 2.085,
    body: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  },
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
// 纯 ASCII 字符串 base64（H5 与小程序均可用，不依赖 btoa）
function toBase64(str) {
  let out = ''
  for (let i = 0; i < str.length; i += 3) {
    const c1 = str.charCodeAt(i)
    const c2 = i + 1 < str.length ? str.charCodeAt(i + 1) : 0
    const c3 = i + 2 < str.length ? str.charCodeAt(i + 2) : 0
    out += B64_CHARS[c1 >> 2]
    out += B64_CHARS[((c1 & 3) << 4) | (c2 >> 4)]
    out += i + 1 < str.length ? B64_CHARS[((c2 & 15) << 2) | (c3 >> 6)] : '='
    out += i + 2 < str.length ? B64_CHARS[c3 & 63] : '='
  }
  return out
}

const iconCache = {}
function buildIcon(key, color) {
  const cacheKey = key + color
  if (iconCache[cacheKey]) return iconCache[cacheKey]
  const icon = ICONS[key]
  const svg = icon
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="' +
      icon.vb +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="' +
      icon.sw +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      icon.body +
      '</svg>'
    : ''
  iconCache[cacheKey] = 'data:image/svg+xml;base64,' + toBase64(svg)
  return iconCache[cacheKey]
}

export default {
  name: 'TabBar',
  props: {
    current: { type: Number, default: 0 },
  },
  data() {
    return { tabs: TABS }
  },
  computed: {
    // 底部导航跟随界面主题（夜读为深色），浅色下保持原配色
    barStyle() {
      const dark = settings.uiTheme === 'yedu'
      const t = uiTheme()
      return {
        backgroundColor: t.bg,
        borderTopColor: t.line,
        '--scq-tab-sub': dark ? '#a8a69e' : '#a89e8f',
        '--scq-tab-active': dark ? '#e5665a' : '#b5352a',
      }
    },
  },
  methods: {
    iconSrc(key, active) {
      const dark = settings.uiTheme === 'yedu'
      const color = active ? (dark ? '#e5665a' : '#b5352a') : (dark ? '#a8a69e' : '#a89e8f')
      return buildIcon(key, color)
    },
    switchTab(item, i) {
      if (i === this.current) return
      uni.redirectTo({ url: item.path })
    },
  },
}
</script>

<style>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 110rpx;
  padding-bottom: env(safe-area-inset-bottom);
  box-sizing: content-box;
  display: flex;
  flex-direction: row;
  background-color: #fffdf7;
  border-top: 1rpx solid #e8ddc9;
  z-index: 100;
}
.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
/* 五个图标统一容器与视觉尺寸 */
.tab-icon {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab-icon-img {
  width: 44rpx;
  height: 44rpx;
  display: block;
}
/* 标签统一字号、行高与占位，选中加粗不影响基线 */
.tab-label {
  font-size: 22rpx;
  line-height: 28rpx;
  height: 28rpx;
  margin-top: 4rpx;
  color: var(--scq-tab-sub, #a89e8f);
}
.tab-item.active .tab-label {
  color: var(--scq-tab-active, #b5352a);
  font-weight: bold;
}
</style>
