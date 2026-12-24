<template>
  <view v-if="show" class="cm-mask" @tap="$emit('cancel')">
    <view class="cm-panel" @tap.stop>
      <text class="cm-title">{{ title }}</text>
      <text class="cm-content">{{ content }}</text>
      <view class="cm-actions">
        <view class="cm-btn cm-btn-cancel" @tap="$emit('cancel')"><text>{{ cancelText }}</text></view>
        <view class="cm-btn cm-btn-confirm" @tap="$emit('confirm')"><text>{{ confirmText }}</text></view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'ConfirmModal',
  props: {
    show: { type: Boolean, default: false },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    confirmText: { type: String, default: '确定' },
    cancelText: { type: String, default: '取消' },
  },
  emits: ['confirm', 'cancel'],
}
</script>

<style>
.cm-mask {
  position: fixed;
  left: 0; top: 0; right: 0; bottom: 0;
  z-index: 1000;
  background-color: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 48rpx;
  box-sizing: border-box;
}
.cm-panel {
  width: 100%;
  max-width: 560rpx;
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 24rpx;
  padding: 40rpx 36rpx 0;
  box-sizing: border-box;
}
.cm-title {
  display: block;
  font-size: 34rpx;
  font-weight: bold;
  color: var(--scq-ctrl-ink, #2b2622);
  text-align: center;
}
.cm-content {
  display: block;
  font-size: 27rpx;
  color: var(--scq-ctrl-sub, #8b8275);
  line-height: 1.6;
  text-align: center;
  margin-top: 24rpx;
}
.cm-actions {
  display: flex;
  flex-direction: row;
  margin-top: 36rpx;
  margin-left: -36rpx;
  margin-right: -36rpx;
  border-top: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
}
.cm-btn {
  flex: 1;
  height: 96rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
}
.cm-btn text { font-size: 30rpx; }
.cm-btn-cancel text { color: var(--scq-ctrl-sub, #8b8275); }
.cm-btn-confirm { border-left: 1rpx solid var(--scq-ctrl-line, #e8ddc9); }
.cm-btn-confirm text { color: var(--scq-ctrl-accent, #b5352a); font-weight: bold; }
</style>
