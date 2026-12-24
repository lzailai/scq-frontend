<template>
  <view class="sh-page" :style="pageStyle">
    <view class="sh-stage">
      <image
        v-if="cardSrc"
        class="sh-preview"
        :src="cardSrc"
        mode="widthFix"
        @tap="previewCard"
      />
      <view v-else class="sh-loading"><text>正在生成分享卡…</text></view>
    </view>

    <view class="sh-actions">
      <view class="sh-btn sh-btn-save" @tap="saveToAlbum"><text>存到相册</text></view>
      <!-- #ifdef MP-WEIXIN -->
      <button class="sh-btn sh-btn-send" open-type="share"><text>发给朋友</text></button>
      <!-- #endif -->
      <!-- #ifdef H5 -->
      <view class="sh-btn sh-btn-send" @tap="sendToFriend"><text>发给朋友</text></view>
      <!-- #endif -->
    </view>

    <text class="sh-tip">图片尺寸 1080×1440（3:4） · 点图片可放大、长按保存</text>

    <!-- #ifndef H5 -->
    <canvas type="2d" id="shareCanvas" class="sh-canvas"></canvas>
    <!-- #endif -->

    <confirm-modal
      :show="authOpen"
      title="需要相册权限"
      content="请在设置中允许保存图片到相册"
      confirm-text="去设置"
      cancel-text="取消"
      @confirm="confirmAuth"
      @cancel="authOpen = false"
    />
  </view>
</template>

<script>
import poems from '../../data/poems.json'
import ConfirmModal from '../../components/ConfirmModal.vue'
import { settings, fontFamily, paperTheme, uiPageStyle, uiCtrlVars } from '../../utils/settings.js'
import { display } from '../../utils/zh.js'
import { drawShareCard, SHARE_PIXEL_W, SHARE_PIXEL_H, SHARE_SCALE } from '../../utils/shareCard.js'

export default {
  components: { ConfirmModal },
  data() {
    return {
      authOpen: false,
      poem: { t: '', a: '', d: '', type: '诗', lines: [] },
      cardSrc: '',
      fileName: '诗词曲-分享卡.png',
    }
  },
  computed: {
    pageStyle() {
      return Object.assign({}, uiPageStyle(), uiCtrlVars())
    },
  },
  onLoad(options) {
    const key = options && options.key ? decodeURIComponent(options.key) : ''
    const found = poems.find((p) => `${p.t}|${p.a}` === key) || poems[0]
    if (found) {
      this.poem = found
      this.fileName = `诗词曲-${found.t || '分享卡'}.png`
    }
    uni.setNavigationBarTitle({ title: '分享卡' })
  },
  onReady() {
    this.renderCard()
  },
  methods: {
    display,
    drawOpts() {
      return {
        fontFamily: fontFamily(),
        lineMode: settings.lineMode,
        paper: paperTheme(),
      }
    },
    // #ifdef H5
    async renderCard() {
      try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready
      } catch (e) { /* ignore */ }
      const cv = document.createElement('canvas')
      cv.width = SHARE_PIXEL_W
      cv.height = SHARE_PIXEL_H
      const ctx = cv.getContext('2d')
      ctx.scale(SHARE_SCALE, SHARE_SCALE)
      drawShareCard(ctx, this.poem, this.drawOpts())
      this.cardSrc = cv.toDataURL('image/png')
    },
    // #endif
    // #ifndef H5
    renderCard() {
      uni.createSelectorQuery().in(this).select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
        const node = res && res[0] && res[0].node
        if (!node) { uni.showToast({ title: '生成失败', icon: 'none' }); return }
        node.width = SHARE_PIXEL_W
        node.height = SHARE_PIXEL_H
        const ctx = node.getContext('2d')
        ctx.scale(SHARE_SCALE, SHARE_SCALE)
        drawShareCard(ctx, this.poem, this.drawOpts())
        uni.canvasToTempFilePath({
          canvas: node,
          fileType: 'png',
          success: (r) => { this.cardSrc = r.tempFilePath },
          fail: () => uni.showToast({ title: '生成失败', icon: 'none' }),
        }, this)
      })
    },
    // #endif
    previewCard() {
      if (!this.cardSrc) return
      uni.previewImage({ urls: [this.cardSrc] })
    },
    // 存到相册：H5 触发图片下载；小程序写入相册并处理授权
    saveToAlbum() {
      if (!this.cardSrc) { uni.showToast({ title: '分享卡尚未生成', icon: 'none' }); return }
      // #ifdef H5
      const a = document.createElement('a')
      a.href = this.cardSrc
      a.download = this.fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      uni.showToast({ title: '已开始保存图片', icon: 'none' })
      // #endif
      // #ifndef H5
      uni.saveImageToPhotosAlbum({
        filePath: this.cardSrc,
        success: () => uni.showToast({ title: '已保存到相册', icon: 'none' }),
        fail: (err) => {
          if (err && /auth|permission/i.test(err.errMsg || '')) {
            this.authOpen = true
          } else {
            uni.showToast({ title: '可长按图片保存', icon: 'none' })
          }
        },
      })
      // #endif
    },
    confirmAuth() {
      this.authOpen = false
      uni.openSetting({})
    },
    // H5 发给朋友：优先系统分享图片，不支持则复制当前链接
    // #ifdef H5
    async sendToFriend() {
      if (!this.cardSrc) { uni.showToast({ title: '分享卡尚未生成', icon: 'none' }); return }
      try {
        const blob = await (await fetch(this.cardSrc)).blob()
        const file = new File([blob], this.fileName, { type: 'image/png' })
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          await navigator.share({ files: [file], title: `诗词曲 · ${this.poem.t}` })
          return
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(window.location.href)
          uni.showToast({ title: '链接已复制，可发给朋友', icon: 'none' })
          return
        }
      } catch (e) { /* ignore */ }
      uni.showToast({ title: '请长按图片保存后分享', icon: 'none' })
    },
    // #endif
  },
  onShareAppMessage() {
    return {
      title: `诗词曲 · ${this.poem.t}`,
      path: `/pages/read/read?key=${encodeURIComponent(`${this.poem.t}|${this.poem.a}`)}`,
    }
  },
}
</script>

<style>
.sh-page {
  min-height: 100vh;
  background-color: #f7f3e8;
  padding: 28rpx 32rpx 40rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.sh-stage {
  width: 100%;
  display: flex;
  justify-content: center;
}
.sh-preview {
  width: 100%;
  max-width: 620rpx;
  border-radius: 8rpx;
  box-shadow: 0 12rpx 36rpx rgba(60, 45, 30, 0.14);
}
.sh-loading {
  width: 100%;
  height: 800rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sh-loading text { font-size: 26rpx; color: #9a9184; }
.sh-actions {
  width: 100%;
  max-width: 620rpx;
  display: flex;
  flex-direction: row;
  margin-top: 40rpx;
}
.sh-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 10rpx;
  box-sizing: border-box;
}
.sh-btn text { font-size: 30rpx; line-height: 1; }
.sh-btn-save {
  background-color: var(--scq-ctrl-accent, #b5352a);
  border: 1rpx solid var(--scq-ctrl-accent, #b5352a);
}
.sh-btn-save text { color: #fff; }
.sh-btn-send {
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  line-height: 88rpx;
  padding: 0;
}
.sh-btn-send::after { border: none; }
.sh-btn-send text { color: var(--scq-ctrl-ink, #2b2622); }
.sh-tip {
  font-size: 22rpx;
  color: var(--scq-ctrl-sub, #9a9184);
  margin-top: 24rpx;
  text-align: center;
}
.sh-canvas {
  position: fixed;
  left: -9999px;
  top: 0;
  width: 1080px;
  height: 1440px;
  opacity: 0;
  pointer-events: none;
}
</style>
