<template>
  <view class="search-page" :style="uiVars">
    <!-- 搜索框 -->
    <view class="search-bar">
      <view class="search-box">
        <text class="search-icon">⌕</text>
        <input
          class="search-input"
          type="text"
          v-model="keyword"
          placeholder="搜诗名、诗人或诗句，如「明月」"
          placeholder-class="search-ph"
          confirm-type="search"
          @input="onInput"
          @confirm="doSearch"
        />
        <view v-if="keyword" class="search-clear-btn" @tap="clear"><text>✕</text></view>
      </view>
    </view>

    <!-- 状态区 -->
    <view class="status">
      <text v-if="!keyword" class="status-empty">共收录 {{ total }} 首诗词曲</text>
      <text v-else-if="results.length" class="status-count">找到 {{ results.length }} 首</text>
      <text v-else class="status-none">没有找到「{{ keyword }}」，换个说法试试</text>
    </view>

    <!-- 结果列表 -->
    <view class="results">
      <view
        v-for="(item, i) in results"
        :key="i"
        class="res-item"
        @tap="openPoem(item)"
      >
        <view class="res-title">
          <text
            v-for="(p, j) in item.titleParts"
            :key="j"
            class="res-seg"
            :class="{ hit: p.hit }"
          >{{ display(p.text) }}</text>
        </view>
        <view class="res-meta">
          <text class="res-author">
            <text
              v-for="(p, j) in item.authorParts"
              :key="j"
              class="res-seg"
              :class="{ hit: p.hit }"
            >{{ display(p.text) }}</text>
          </text>
          <text v-if="item.dynasty" class="res-dynasty">〔{{ item.dynasty }}〕</text>
          <text class="res-sep"> · </text>
          <text class="res-line">
            <text
              v-for="(p, j) in item.lineParts"
              :key="j"
              class="res-seg"
              :class="{ hit: p.hit }"
            >{{ display(p.text) }}</text>
          </text>
        </view>
      </view>
    </view>

    <view class="search-bottom-space"></view>
    <TabBar :current="2" />
  </view>
</template>

<script>
import poems from '../../data/poems.json'
import { searchPoems } from '../../utils/search.js'
import TabBar from '../../components/TabBar.vue'
import { uiTheme, settings, uiCtrlVars, applyNavBar } from '../../utils/settings.js'
import { display } from '../../utils/zh.js'

export default {
  components: { TabBar },
  computed: {
    uiVars() {
      const t = uiTheme()
      const v = { backgroundColor: t.page, ...uiCtrlVars() }
      if (settings.uiPaperImage) {
        v.backgroundImage = `url(${settings.uiPaperImage})`
        v.backgroundSize = 'cover'
        v.backgroundPosition = 'center'
        v.backgroundRepeat = 'no-repeat'
        v.backgroundAttachment = 'fixed'
      }
      return v
    },
  },
  data() {
    return {
      display,
      keyword: '',
      results: [],
      total: poems.length,
      timer: null,
    }
  },
  onShow() {
    applyNavBar()
  },
  onUnload() {
    if (this.timer) clearTimeout(this.timer)
  },
  methods: {
    onInput() {
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => this.doSearch(), 220)
    },
    doSearch() {
      const q = this.keyword.trim()
      this.results = q ? searchPoems(q, poems) : []
    },
    clear() {
      if (this.timer) clearTimeout(this.timer)
      this.keyword = ''
      this.results = []
    },
    openPoem(item) {
      const key = encodeURIComponent(item.key)
      uni.navigateTo({ url: `/pages/read/read?key=${key}` })
    },
  },
}
</script>

<style>
.search-page { min-height: 100vh; background-color: #f7f3e8; box-sizing: border-box; }

/* 搜索框 */
.search-bar { padding: 24rpx 32rpx 12rpx; }
.search-box {
  display: flex;
  flex-direction: row;
  align-items: center;
  height: 80rpx;
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e4d9c3);
  border-radius: 40rpx;
  padding: 0 28rpx;
}
.search-icon { font-size: 40rpx; color: var(--scq-ctrl-accent, #b5352a); margin-right: 14rpx; line-height: 1; }
.search-input { flex: 1; font-size: 28rpx; color: var(--scq-ctrl-ink, #2b2622); }
.search-ph { color: var(--scq-ctrl-sub, #b3a894); }
.search-clear-btn {
  width: 44rpx; height: 44rpx; display: flex; align-items: center; justify-content: center;
  background-color: var(--scq-ctrl-chip, #eee7d8); border-radius: 50%; margin-left: 12rpx;
}
.search-clear-btn text { font-size: 24rpx; color: var(--scq-ctrl-sub, #8b8275); }

/* 状态区 */
.status { padding: 16rpx 36rpx 8rpx; }
.status text { font-size: 24rpx; color: var(--scq-ctrl-sub, #9a9184); }
.status-count { color: var(--scq-ctrl-accent, #b5352a); }

/* 结果列表 */
.results { padding: 8rpx 24rpx; }
.res-item {
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 14rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 18rpx;
}
.res-title { font-size: 34rpx; color: var(--scq-ctrl-ink, #2b2622); font-weight: bold; line-height: 1.4; }
.res-meta { margin-top: 10rpx; font-size: 24rpx; color: var(--scq-ctrl-sub, #8b8275); line-height: 1.5; }
.res-author { color: var(--scq-ctrl-sub, #6b6152); }
.res-dynasty { color: var(--scq-ctrl-sub, #a89d8b); }
.res-sep { color: var(--scq-ctrl-sub, #c9bfae); }
.res-line { color: var(--scq-ctrl-sub, #6b6152); }
.res-seg.hit { color: var(--scq-ctrl-accent, #b5352a); font-weight: bold; }

.search-bottom-space { height: 160rpx; }
</style>
