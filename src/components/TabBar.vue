<template>
  <view class="tabbar" :style="barStyle">
    <view
      v-for="(item, i) in tabs"
      :key="item.path"
      class="tab-item"
      :class="{ active: current === i }"
      @tap="switchTab(item, i)"
    >
      <view class="tab-icon" :class="'ico-' + item.key">
        <text class="glyph">{{ item.glyph }}</text>
      </view>
      <text class="tab-label">{{ item.label }}</text>
    </view>
  </view>
</template>

<script>
import { settings, uiTheme } from '../utils/settings.js'

// 自定义底部导航：主动切换页面，避免依赖原生 tabBar 的图片资源。
const TABS = [
  { key: 'today', path: '/pages/index/index', label: '今日', glyph: '☀' },
  { key: 'list', path: '/pages/list/list', label: '诗单', glyph: '▤' },
  { key: 'search', path: '/pages/search/search', label: '搜索', glyph: '⌕' },
  { key: 'mine', path: '/pages/mine/mine', label: '我的', glyph: '◉' },
  { key: 'settings', path: '/pages/settings/settings', label: '设置', glyph: '⚙' },
]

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
.tab-icon {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.glyph {
  font-size: 40rpx;
  line-height: 1;
  color: var(--scq-tab-sub, #a89e8f);
}
.tab-item.active .glyph {
  color: var(--scq-tab-active, #b5352a);
}
.tab-label {
  font-size: 22rpx;
  color: var(--scq-tab-sub, #a89e8f);
  margin-top: 6rpx;
}
.tab-item.active .tab-label {
  color: var(--scq-tab-active, #b5352a);
  font-weight: bold;
}
</style>
