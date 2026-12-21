<template>
  <view class="page">
    <view class="card">
      <view class="icon">◉</view>
      <text class="title">我的</text>
      <text class="desc">学习进度与设置功能建设中</text>
      <view class="btn" @tap="goHome"><text>回到今日一诗</text></view>
    </view>
    <TabBar :current="3" />
  </view>
</template>

<script>
import TabBar from '../../components/TabBar.vue'
export default {
  components: { TabBar },
  methods: {
    goHome() { uni.redirectTo({ url: '/pages/index/index' }) },
  },
}
</script>

<style>
.page { min-height: 100vh; background-color: #f7f3e8; padding: 160rpx 40rpx 140rpx; box-spacing: border-box; box-sizing: border-box; }
.card { background-color: #fffdf7; border: 1rpx solid #e4d9c3; border-radius: 16rpx; padding: 80rpx 40rpx; display: flex; flex-direction: column; align-items: center; }
.icon { font-size: 96rpx; color: #d8cfbd; line-height: 1; }
.title { font-size: 40rpx; font-weight: bold; color: #8c2b23; margin-top: 24rpx; }
.desc { font-size: 26rpx; color: #8b8275; margin-top: 20rpx; text-align: center; }
.btn { margin-top: 48rpx; padding: 18rpx 48rpx; background-color: #b5352a; border-radius: 40rpx; }
.btn text { color: #fff; font-size: 28rpx; }
</style>
