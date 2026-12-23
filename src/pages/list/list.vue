<template>
  <view class="list-page" :style="uiVars">
    <view class="card">
      <view class="icon">▤</view>
      <text class="title">诗单</text>
      <text class="list-desc">收藏与学习列表功能建设中</text>
      <view class="btn" @tap="goHome"><text>回到今日一诗</text></view>
    </view>
    <TabBar :current="1" />
  </view>
</template>

<script>
import TabBar from '../../components/TabBar.vue'
import { uiTheme, settings, uiCtrlVars } from '../../utils/settings.js'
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
  methods: {
    goHome() { uni.redirectTo({ url: '/pages/index/index' }) },
  },
}
</script>

<style>
.list-page { min-height: 100vh; background-color: #f7f3e8; padding: 160rpx 40rpx 140rpx; box-sizing: border-box; }
.card { background-color: var(--scq-ctrl-bg, #fffdf7); border: 1rpx solid var(--scq-ctrl-line, #e4d9c3); border-radius: 16rpx; padding: 80rpx 40rpx; display: flex; flex-direction: column; align-items: center; }
.icon { font-size: 96rpx; color: var(--scq-ctrl-sub, #d8cfbd); line-height: 1; }
.title { font-size: 40rpx; font-weight: bold; color: var(--scq-ctrl-accent, #8c2b23); margin-top: 24rpx; }
.list-desc { font-size: 26rpx; color: var(--scq-ctrl-sub, #8b8275); margin-top: 20rpx; text-align: center; }
.btn { margin-top: 48rpx; padding: 18rpx 48rpx; background-color: var(--scq-ctrl-accent, #b5352a); border-radius: 40rpx; }
.btn text { color: #fff; font-size: 28rpx; }
</style>
