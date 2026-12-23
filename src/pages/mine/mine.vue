<template>
  <view class="mine-page" :style="uiVars">
    <!-- 打卡：先出页面占位，暂不记录 -->
    <view class="section">
      <text class="section-title">打卡</text>
      <view class="month-bar">
        <text class="month-arrow" @tap="prevMonth">‹</text>
        <text class="month-label" @tap="goToday">{{ viewYear }}年{{ pad(viewMonth + 1) }}月</text>
        <text class="month-arrow" @tap="nextMonth">›</text>
      </view>
      <view class="week-row">
        <text v-for="w in weekDays" :key="w" class="week-day">{{ w }}</text>
      </view>
      <view class="cal-grid">
        <view
          v-for="(d, i) in calendar"
          :key="i"
          class="cal-cell"
          :class="{ 'is-muted': d.muted, 'is-weekend': d.weekend, 'is-today': d.today }"
        >
          <text class="cal-num">{{ d.day }}</text>
        </view>
      </view>
      <text class="checkin-tip">连续打卡 0 天 · 累计 0 天。背会一首、复习一首或默写 80 分以上，当天就算打卡。</text>
    </view>

    <!-- 收藏 / 背会了 -->
    <view class="mine-seg">
      <view class="mine-seg-item" :class="{ on: tab === 'fav' }" @tap="tab = 'fav'"><text>收藏</text></view>
      <view class="mine-seg-item" :class="{ on: tab === 'recite' }" @tap="tab = 'recite'"><text>背会了</text></view>
    </view>

    <view v-if="tab === 'fav'" class="list">
      <view
        v-for="item in favorites"
        :key="item.key"
        class="poem-row"
        @tap="openPoem(item)"
      >
        <view class="poem-body">
          <text class="mine-poem-title">{{ item.t }}</text>
          <text class="poem-sub">{{ item.a }} · {{ firstLine(item.key) }}</text>
        </view>
        <!-- 预留「★ 待复习」位置，复习功能启用后再显示 -->
        <view class="poem-badge"></view>
      </view>
      <view v-if="!favorites.length" class="empty"><text>还没有收藏的诗，去读页点「收藏」吧</text></view>
    </view>
    <view v-else class="empty"><text>背会了功能建设中</text></view>

    <!-- 清空我的记录 -->
    <view class="section clear-section">
      <view class="clear-row" @tap="clearAll">
        <text class="clear-label">清空我的记录</text>
        <text class="mine-clear-btn">清空</text>
      </view>
    </view>

    <TabBar :current="3" />
  </view>
</template>

<script>
import TabBar from '../../components/TabBar.vue'
import poems from '../../data/poems.json'
import { uiTheme, settings, uiCtrlVars } from '../../utils/settings.js'
import { getFavorites, clearRecords } from '../../utils/records.js'

const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六']
const GRID_CELLS = 42 // 固定 6 行 × 7 列

function dateKey(d) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}

export default {
  components: { TabBar },
  data() {
    const now = new Date()
    return {
      weekDays: WEEK_DAYS,
      tab: 'fav',
      favorites: [],
      today: now,
      viewYear: now.getFullYear(),
      viewMonth: now.getMonth(),
    }
  },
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
    // 周日起始整月视图，固定 42 格：上月/下月补位灰显，周末红色，今天红框描边
    calendar() {
      const y = this.viewYear
      const m = this.viewMonth
      const firstDow = new Date(y, m, 1).getDay()
      const todayKey = dateKey(this.today)
      const cells = []
      for (let i = 0; i < GRID_CELLS; i++) {
        const date = new Date(y, m, 1 - firstDow + i)
        const dow = date.getDay()
        cells.push({
          day: date.getDate(),
          muted: date.getFullYear() !== y || date.getMonth() !== m,
          weekend: dow === 0 || dow === 6,
          today: dateKey(date) === todayKey,
        })
      }
      return cells
    },
  },
  onShow() {
    this.today = new Date()
    this.loadFavorites()
  },
  methods: {
    pad(n) {
      return n < 10 ? `0${n}` : `${n}`
    },
    prevMonth() {
      const d = new Date(this.viewYear, this.viewMonth - 1, 1)
      this.viewYear = d.getFullYear()
      this.viewMonth = d.getMonth()
    },
    nextMonth() {
      const d = new Date(this.viewYear, this.viewMonth + 1, 1)
      this.viewYear = d.getFullYear()
      this.viewMonth = d.getMonth()
    },
    goToday() {
      this.today = new Date()
      this.viewYear = this.today.getFullYear()
      this.viewMonth = this.today.getMonth()
    },
    loadFavorites() {
      this.favorites = getFavorites()
    },
    firstLine(key) {
      const p = poems.find((x) => `${x.t}|${x.a}` === key)
      return p && p.lines && p.lines.length ? p.lines[0] : ''
    },
    openPoem(item) {
      uni.navigateTo({ url: `/pages/read/read?key=${encodeURIComponent(item.key)}` })
    },
    clearAll() {
      uni.showModal({
        title: '清空我的记录',
        content: '将清空收藏等学习记录，不影响字体、主题等设置。确定清空吗？',
        confirmText: '清空',
        success: (res) => {
          if (!res.confirm) return
          clearRecords()
          this.loadFavorites()
          uni.showToast({ title: '已清空', icon: 'none' })
        },
      })
    },
  },
}
</script>

<style>
.mine-page {
  min-height: 100vh;
  background-color: #f6f2e9;
  padding: 40rpx 32rpx 160rpx;
  box-sizing: border-box;
}
.section { margin-bottom: 36rpx; }
.section-title { display: block; font-size: 32rpx; font-weight: bold; color: var(--scq-ctrl-ink, #2b2622); margin-bottom: 24rpx; }
.month-bar { display: flex; flex-direction: row; align-items: center; justify-content: space-between; margin-bottom: 20rpx; }
.month-arrow {
  width: 64rpx;
  height: 56rpx;
  line-height: 52rpx;
  text-align: center;
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 12rpx;
  background-color: var(--scq-ctrl-bg, #fffdf7);
  font-size: 36rpx;
  color: var(--scq-ctrl-ink, #2b2622);
}
.month-label { font-size: 30rpx; font-weight: bold; color: var(--scq-ctrl-ink, #2b2622); }
.week-row { display: flex; flex-direction: row; margin-bottom: 12rpx; }
.week-day {
  width: calc((100% - 70rpx) / 7);
  margin: 0 5rpx;
  text-align: center;
  font-size: 22rpx;
  color: var(--scq-ctrl-sub, #8b8275);
}
.cal-grid { display: flex; flex-direction: row; flex-wrap: wrap; }
.cal-cell {
  box-sizing: border-box;
  width: calc((100% - 70rpx) / 7);
  height: 76rpx;
  margin: 0 5rpx 10rpx;
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 12rpx;
  background-color: var(--scq-ctrl-bg, #fffdf7);
  display: flex;
  align-items: center;
  justify-content: center;
}
.cal-num { font-size: 26rpx; color: var(--scq-ctrl-ink, #2b2622); }
.cal-cell.is-weekend .cal-num { color: var(--scq-ctrl-accent, #b5352a); }
.cal-cell.is-muted .cal-num { color: var(--scq-ctrl-sub, #c8bfb0); }
.cal-cell.is-today { border: 3rpx solid var(--scq-ctrl-accent, #b5352a); }
.checkin-tip {
  display: block;
  font-size: 24rpx;
  line-height: 1.6;
  color: var(--scq-ctrl-sub, #8b8275);
  margin-top: 12rpx;
}
.mine-seg {
  display: flex;
  flex-direction: row;
  background-color: var(--scq-ctrl-track, #efe9dc);
  border-radius: 999rpx;
  padding: 6rpx;
  margin-bottom: 24rpx;
}
.mine-seg-item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  border-radius: 999rpx;
}
.mine-seg-item text { font-size: 28rpx; color: var(--scq-ctrl-sub, #8b8275); }
.mine-seg-item.on { background-color: var(--scq-ctrl-active, #3a3531); }
.mine-seg-item.on text { color: #fff; font-weight: bold; }
.list {
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 16rpx;
  margin-bottom: 36rpx;
}
.poem-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx 28rpx;
  border-bottom: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
}
.poem-body { flex: 1; overflow: hidden; }
.mine-poem-title {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  color: var(--scq-ctrl-ink, #2b2622);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.poem-sub {
  display: block;
  font-size: 24rpx;
  color: var(--scq-ctrl-sub, #8b8275);
  margin-top: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.poem-badge { width: 110rpx; text-align: right; flex-shrink: 0; }
.poem-badge text { font-size: 22rpx; color: var(--scq-ctrl-accent, #b5352a); }
.empty {
  padding: 64rpx 32rpx;
  text-align: center;
  font-size: 26rpx;
  color: var(--scq-ctrl-sub, #8b8275);
}
.clear-section { margin-top: 40rpx; }
.clear-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx;
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 16rpx;
}
.clear-label { font-size: 30rpx; color: var(--scq-ctrl-ink, #2b2622); }
.mine-clear-btn {
  padding: 10rpx 32rpx;
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 999rpx;
  font-size: 26rpx;
  color: var(--scq-ctrl-sub, #8b8275);
}
</style>
