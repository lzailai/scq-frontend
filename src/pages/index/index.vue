<template>
  <view class="page" :style="themeVars">
    <!-- 品牌顶栏 -->
    <view class="topbar">
      <view class="brand-wrap">
        <view class="seal"><text class="seal-text">{{ display(poem.type) }}</text></view>
        <view class="brand-text">
          <text class="brand-name">诗词曲</text>
          <text class="brand-sub">爱上诗词曲，一个辅助学习语文的小程序。</text>
        </view>
      </view>
    </view>

    <!-- 日期与栏目 -->
    <view class="date-row">
      <text class="date-text">{{ dateText }}</text>
      <text class="column-tag">今日一{{ display(poem.type) }}</text>
    </view>

    <!-- 诗词卡片 -->
    <view class="poem-card" :style="cardStyle">
      <view v-if="settings.paper === 'custom' && settings.paperImage" class="paper-photo" :style="{ backgroundImage: 'url(' + settings.paperImage + ')' }"></view>
      <text class="poem-title">{{ display(poem.title) }}</text>
      <text class="poem-author">〔{{ poem.dynasty }}〕{{ display(poem.author) }}</text>
      <view class="poem-lines">
        <view v-for="(line, i) in poem.lines" :key="i" class="poem-line">
          <text class="line-text" :style="{ fontSize: Math.round(poem.lineFontSize * fontScale) + 'rpx' }">{{ display(line) }}</text>
        </view>
      </view>
    </view>

    <!-- 主操作区 -->
    <view class="actions">
      <view class="btn-primary" @tap="readPoem"><text>读这首</text></view>
      <view class="btn-ghost" @tap="randomPoem"><text>换一首</text></view>
    </view>

    <!-- 学段筛选 -->
    <view class="stage-tabs">
      <view
        v-for="s in stages"
        :key="s.key"
        class="stage-tab"
        :class="{ on: stage === s.key }"
        @tap="switchStage(s.key)"
      ><text>{{ s.label }}</text></view>
    </view>

    <!-- 学习统计 -->
    <view class="stats">
      <view class="stat-card">
        <text class="stat-num">{{ stats.memorized }}</text>
        <text class="stat-label">已背会</text>
      </view>
      <view class="stat-card">
        <text class="stat-num">{{ stats.streak }}</text>
        <text class="stat-label">连续打卡</text>
      </view>
      <view class="stat-card">
        <text class="stat-num">{{ stats.favorites }}</text>
        <text class="stat-label">收藏</text>
      </view>
    </view>

    <!-- 功能入口 -->
    <view class="entries">
      <view class="entry-card" @tap="goPlaceholder('诗人足迹', 2)">
        <text class="entry-title">诗人足迹</text>
        <text class="entry-desc">李白杜甫苏轼……一生走过的地方</text>
      </view>
      <view class="entry-card" @tap="goPlaceholder('飞花令', 2)">
        <text class="entry-title">飞花令</text>
        <text class="entry-desc">出一个字，看课本里有几句</text>
      </view>
    </view>

    <view class="bottom-space"></view>
    <TabBar :current="0" />
  </view>
</template>

<script>
import poems from '../../data/poems.json'
import { splitLines } from '../../utils/pinyin.js'
import { settings, fontFamily, paperTheme, FONT_SCALE } from '../../utils/settings.js'
import { display } from '../../utils/zh.js'
import TabBar from '../../components/TabBar.vue'

const BASE_DATE = new Date(2026, 0, 1)
const WEEK = ['日', '一', '二', '三', '四', '五', '六']
const STAGES = [
  { key: 'all', label: '全部' },
  { key: '小学', label: '小学' },
  { key: '初中', label: '初中' },
  { key: '高中', label: '高中' },
]
const STAT_KEY = 'yinshi_stats'

export default {
  components: { TabBar },
  data() {
    return {
      settings,
      display,
      allPoems: poems,
      stage: 'all',
      index: 0,
      poem: { title: '', author: '', dynasty: '', grade: '', type: '诗', lines: [], lineFontSize: 36 },
      dateText: '',
      stages: STAGES,
      stats: { memorized: 0, streak: 0, favorites: 0 },
    }
  },
  computed: {
    poemFont() {
      return fontFamily()
    },
    fontScale() { return FONT_SCALE[settings.fontSize] || 1 },
    theme() {
      return paperTheme()
    },
    themeVars() {
      const t = this.theme
      return { backgroundColor: t.page, '--scq-bg': t.bg, '--scq-ink': t.ink, '--scq-sub': t.sub, '--scq-line': t.line }
    },
    cardStyle() {
      const t = this.theme
      return { fontFamily: this.poemFont, backgroundColor: t.bg, borderColor: t.line, color: t.ink }
    },
    pool() {
      // 今日一诗以课本诗为主：'全部'取带年级的课本诗，保证短小、有徽章。
      if (this.stage === 'all') return this.allPoems.filter((p) => p.tb)
      const list = this.allPoems.filter((p) => p.stage === this.stage)
      return list.length ? list : this.allPoems.filter((p) => p.tb)
    },
  },
  onLoad() {
    const now = new Date()
    this.dateText = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · 星期${WEEK[now.getDay()]}`
    this.loadStats()
    this.pickToday()
  },
  onShow() {
    this.loadStats()
  },
  // 转发给朋友（微信胶囊 ··· → 转发）
  onShareAppMessage() {
    return {
      title: `诗词曲 · 今日一${this.poem.type}：${this.poem.title}`,
      path: '/pages/index/index',
    }
  },
  // 分享到朋友圈（微信胶囊 ··· → 分享到朋友圈）
  onShareTimeline() {
    return {
      title: `诗词曲 · 今日一${this.poem.type}：${this.poem.title}`,
      query: '',
    }
  },
  methods: {
    pickToday() {
      const pool = this.pool.length ? this.pool : this.allPoems
      const dayNum = Math.floor((new Date() - BASE_DATE) / 86400000)
      this.index = ((dayNum % pool.length) + pool.length) % pool.length
      this.render(pool)
    },
    render(pool) {
      const src = (pool || this.pool)[this.index]
      // 一句一行：诗库按「两句一行」存储，这里按标点拆开，标点跟随前句。
      const lines = splitLines(src.lines)
      // 按最长一句自适应字号：卡片正文可用宽约 480rpx，含标点按全角估算，留出余量。
      // 字号下限 20rpx，保证 5/7 言诗与较长的曲都能单行显示。
      const maxLen = lines.reduce((m, l) => Math.max(m, Array.from(l).length), 1)
      const lineFontSize = Math.max(20, Math.min(38, Math.floor(480 / maxLen)))
      this.poem = {
        title: src.t,
        author: src.a,
        dynasty: src.d,
        grade: src.grade || '',
        type: src.type || '诗',
        lines,
        lineFontSize,
      }
    },
    switchStage(key) {
      this.stage = key
      this.pickToday()
    },
    randomPoem() {
      const pool = this.pool.length ? this.pool : this.allPoems
      let next = this.index
      while (pool.length > 1 && next === this.index) next = Math.floor(Math.random() * pool.length)
      this.index = next
      this.render(pool)
    },
    readPoem() {
      const key = encodeURIComponent(`${this.poem.title}|${this.poem.author}`)
      uni.navigateTo({ url: `/pages/read/read?key=${key}` })
    },
    goPlaceholder(name, tabIndex) {
      uni.showToast({ title: `${name}建设中`, icon: 'none' })
    },
    loadStats() {
      try {
        const s = uni.getStorageSync(STAT_KEY)
        if (s) this.stats = Object.assign(this.stats, s)
      } catch (e) { /* ignore */ }
    },
  },
}
</script>

<style>
.page {
  min-height: 100vh;
  background-color: #f6f2e9;
  padding: 0 32rpx;
  box-sizing: border-box;
}
.topbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
}
.brand-wrap { display: flex; flex-direction: row; align-items: center; }
.seal {
  width: 76rpx;
  height: 76rpx;
  background-color: #b5352a;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 4rpx #b5352a, inset 0 0 0 6rpx #fbf3ec;
}
.seal-text { font-size: 44rpx; color: #fbf3ec; font-weight: bold; line-height: 1; }
.brand-text { display: flex; flex-direction: column; margin-left: 16rpx; min-width: 0; }
.brand-name { font-size: 36rpx; font-weight: bold; color: #2b2622; letter-spacing: 2rpx; }
.brand-sub { font-size: 18rpx; color: #9a9184; margin-top: 6rpx; white-space: nowrap; }
.date-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.date-text { font-size: 26rpx; color: #8b8275; }
.column-tag { font-size: 28rpx; color: #b5352a; font-weight: bold; }
.poem-card {
  background-color: #fffdf7;
  border: 1rpx solid #e8ddc9;
  border-radius: 20rpx;
  padding: 40rpx 32rpx 48rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 8rpx 30rpx rgba(120, 90, 50, 0.06);
}
.poem-title { font-size: 48rpx; font-weight: bold; color: #2b2622; letter-spacing: 4rpx; margin-top: 8rpx; }
.poem-author { font-size: 26rpx; color: #9a9184; margin-top: 16rpx; }
.poem-lines { margin-top: 40rpx; width: 100%; }
.poem-line { text-align: center; margin-bottom: 22rpx; white-space: nowrap; overflow: hidden; }
.line-text { font-size: 36rpx; color: #2b2622; letter-spacing: 0; white-space: nowrap; }
.actions { display: flex; flex-direction: row; margin-top: 36rpx; }
.btn-primary, .btn-ghost {
  flex: 1;
  height: 92rpx;
  border-radius: 46rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
}
.btn-primary { background-color: #b5352a; margin-right: 18rpx; }
.btn-primary text { color: #fff; font-size: 30rpx; }
.btn-ghost { background-color: #fffdf7; border: 1rpx solid #d9cdb8; margin-left: 18rpx; }
.btn-ghost text { color: #6b6259; font-size: 30rpx; }
.stage-tabs {
  display: flex;
  flex-direction: row;
  background-color: #efe9dc;
  border-radius: 40rpx;
  padding: 6rpx;
  margin-top: 32rpx;
}
.stage-tab { flex: 1; height: 68rpx; display: flex; align-items: center; justify-content: center; border-radius: 34rpx; }
.stage-tab text { font-size: 28rpx; color: #7a7268; }
.stage-tab.on { background-color: #3a3531; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.12); }
.stage-tab.on text { color: #fff; font-weight: bold; }
.stats { display: flex; flex-direction: row; margin-top: 28rpx; }
.stat-card {
  flex: 1;
  background-color: #fffdf7;
  border: 1rpx solid #e8ddc9;
  border-radius: 16rpx;
  margin: 0 8rpx;
  padding: 28rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat-card:first-child { margin-left: 0; }
.stat-card:last-child { margin-right: 0; }
.stat-num { font-size: 44rpx; font-weight: bold; color: #b5352a; line-height: 1; }
.stat-label { font-size: 24rpx; color: #8b8275; margin-top: 12rpx; }
.entries { display: flex; flex-direction: row; margin-top: 28rpx; }
.entry-card {
  flex: 1;
  background-color: #fffdf7;
  border: 1rpx solid #e8ddc9;
  border-radius: 16rpx;
  margin: 0 8rpx;
  padding: 28rpx 24rpx;
  display: flex;
  flex-direction: column;
}
.entry-card:first-child { margin-left: 0; }
.entry-card:last-child { margin-right: 0; }
.entry-title { font-size: 32rpx; font-weight: bold; color: #b5352a; }
.entry-desc { font-size: 22rpx; color: #8b8275; margin-top: 14rpx; line-height: 1.5; }
.bottom-space { height: 160rpx; }

/* 纸面主题：设置页下发的 CSS 变量 */
.page { background-color: var(--scq-page, #f6f2e9); }
.paper-photo { position: absolute; left: 0; right: 0; top: 0; bottom: 0; background-size: cover; background-position: center; opacity: .16; z-index: 0; }
.poem-card { position: relative; overflow: hidden; background-color: var(--scq-bg, #fffdf7); border-color: var(--scq-line, #e8ddc9); }
.poem-card > text, .poem-card > view:not(.paper-photo) { position: relative; z-index: 1; }
.poem-title, .line-text { color: var(--scq-ink, #2b2622); }
.poem-author, .date-text { color: var(--scq-sub, #8b8275); }
.stage-tab, .stat-card, .entry-card { background-color: var(--scq-bg, #fffdf7); border-color: var(--scq-line, #e8ddc9); }
.stage-tab text, .stat-label, .entry-desc { color: var(--scq-sub, #8b8275); }
.stage-tab.on { background-color: var(--scq-ink, #3a3531); }
.stage-tab.on text { color: var(--scq-bg, #fff); }
</style>
