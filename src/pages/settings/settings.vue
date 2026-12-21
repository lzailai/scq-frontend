<template>
  <view class="page">
    <!-- 字体 -->
    <view class="group">
      <text class="group-title">字体</text>
      <view class="font-grid">
        <view
          v-for="f in fonts"
          :key="f.key"
          class="font-card"
          :class="{ on: s.font === f.key }"
          @tap="setFont(f.key)"
        >
          <text class="font-sample" :style="{ fontFamily: f.family }">诗</text>
          <text class="font-name">{{ f.name }}</text>
          <text class="font-note">{{ f.note }}</text>
        </view>
      </view>
      <text class="desc">诗文所用字体，导出图片和打印也用它；只下载选中的第一种。</text>
    </view>

    <!-- 纸面 -->
    <view class="group">
      <text class="group-title">纸面</text>
      <view class="paper-grid">
        <view
          v-for="p in papers"
          :key="p.key"
          class="paper-card"
          :class="{ on: s.paper === p.key }"
          :style="{ backgroundColor: p.bg, borderColor: p.line }"
          @tap="choosePaper(p.key)"
        >
          <text class="paper-sample" :style="{ color: p.ink }">诗</text>
          <text class="paper-name" :style="{ color: p.sub }">{{ p.label }}</text>
        </view>
      </view>
      <text class="desc">自定义背景的图片只存在这台设备上，不会上传。</text>
      <text v-if="s.paperImage" class="link" @tap="pickPaperImage">更换自定义背景图片</text>
    </view>

    <!-- 分段选择：字号 / 拼音 / 行距 / 简繁 / 竖排方向 -->
    <view class="row">
      <text class="row-label">字号</text>
      <view class="seg">
        <view v-for="o in sizeOpts" :key="o.key" class="seg-item" :class="{ on: s.fontSize === o.key }" @tap="set('fontSize', o.key)"><text>{{ o.label }}</text></view>
      </view>
    </view>
    <view class="row">
      <text class="row-label">拼音</text>
      <view class="seg">
        <view v-for="o in pinyinOpts" :key="o.key" class="seg-item" :class="{ on: s.pinyinSize === o.key }" @tap="set('pinyinSize', o.key)"><text>{{ o.label }}</text></view>
      </view>
    </view>
    <view class="row">
      <text class="row-label">行距</text>
      <view class="seg">
        <view v-for="o in spaceOpts" :key="o.key" class="seg-item" :class="{ on: s.lineSpacing === o.key }" @tap="set('lineSpacing', o.key)"><text>{{ o.label }}</text></view>
      </view>
    </view>
    <view class="row">
      <text class="row-label">简繁</text>
      <view class="seg">
        <view class="seg-item" :class="{ on: !s.traditional }" @tap="set('traditional', false)"><text>简体</text></view>
        <view class="seg-item" :class="{ on: s.traditional }" @tap="set('traditional', true)"><text>繁體</text></view>
      </view>
    </view>
    <view class="row">
      <text class="row-label">竖排方向</text>
      <view class="seg">
        <view class="seg-item" :class="{ on: s.verticalDir === 'rtl' }" @tap="set('verticalDir', 'rtl')"><text>从右到左</text></view>
        <view class="seg-item" :class="{ on: s.verticalDir === 'ltr' }" @tap="set('verticalDir', 'ltr')"><text>从左到右</text></view>
      </view>
    </view>
    <text class="row-desc">竖排时生效；在横排、田字格下点它会切到竖排</text>

    <view class="reset-wrap"><text class="reset" @tap="reset">恢复默认</text></view>

    <view class="divider"></view>

    <!-- 读音 -->
    <view class="group">
      <text class="group-title">读音</text>
      <view class="switch-row">
        <view class="switch-text">
          <text class="switch-title">课本读音修正</text>
          <text class="switch-desc">按统编版课本通行读音，如 朝 zhāo、还 huán</text>
        </view>
        <view class="switch" :class="{ on: s.textbookFix }" @tap="toggle('textbookFix')"><view class="knob"></view></view>
      </view>
      <view class="switch-row">
        <view class="switch-text">
          <text class="switch-title">吟诵旧读</text>
          <text class="switch-desc">叶音、旧读，如 斜 xiá、衰 cuī；课本已不采用</text>
        </view>
        <view class="switch" :class="{ on: s.reciteOld }" @tap="toggle('reciteOld')"><view class="knob"></view></view>
      </view>
      <view class="switch-row">
        <view class="switch-text">
          <text class="switch-title">平仄标注</text>
          <text class="switch-desc">参考：只标五七言绝句、律诗；按普通话声调，常见入声字算仄</text>
        </view>
        <view class="switch" :class="{ on: s.pingze }" @tap="toggle('pingze')"><view class="knob"></view></view>
      </view>
    </view>

    <view class="bottom-space"></view>
    <TabBar :current="4" />
  </view>
</template>

<script>
import TabBar from '../../components/TabBar.vue'
import { settings, resetSettings, FONTS, PAPERS } from '../../utils/settings.js'
import { loadFont, loadPreviews } from '../../utils/fonts.js'

export default {
  components: { TabBar },
  data() {
    return {
      s: settings,
      fonts: FONTS,
      papers: PAPERS,
      sizeOpts: [
        { key: 'small', label: '小' }, { key: 'mid', label: '中' },
        { key: 'large', label: '大' }, { key: 'huge', label: '特大' },
      ],
      pinyinOpts: [
        { key: 'small', label: '小' }, { key: 'mid', label: '中' }, { key: 'large', label: '大' },
      ],
      spaceOpts: [
        { key: 'tight', label: '紧凑' }, { key: 'mid', label: '适中' }, { key: 'loose', label: '宽松' },
      ],
    }
  },
  onLoad() {
    loadPreviews()
  },
  methods: {
    set(key, value) { this.s[key] = value },
    toggle(key) { this.s[key] = !this.s[key] },
    setFont(key) {
      this.s.font = key
      loadFont(key)
    },
    choosePaper(key) {
      if (key === 'custom') { this.pickPaperImage(); return }
      this.s.paper = key
    },
    // 自定义纸面：本机选图，压缩后只保存在本设备（H5 压缩为 dataURL，小程序 saveFile 持久化）
    pickPaperImage() {
      uni.chooseImage({
        count: 1,
        success: (res) => {
          const path = res.tempFilePaths && res.tempFilePaths[0]
          if (!path) return
          // #ifdef H5
          const img = new Image()
          img.onload = () => {
            const max = 1200
            const ratio = Math.min(1, max / Math.max(img.width, img.height))
            const cv = document.createElement('canvas')
            cv.width = Math.round(img.width * ratio)
            cv.height = Math.round(img.height * ratio)
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
            this.s.paperImage = cv.toDataURL('image/jpeg', 0.78)
            this.s.paper = 'custom'
          }
          img.src = path
          // #endif
          // #ifndef H5
          uni.saveFile({
            tempFilePath: path,
            success: (saved) => {
              this.s.paperImage = saved.savedFilePath
              this.s.paper = 'custom'
            },
            fail: () => uni.showToast({ title: '保存图片失败', icon: 'none' }),
          })
          // #endif
        },
      })
    },
    reset() {
      uni.showModal({
        title: '恢复默认',
        content: '确定把所有设置恢复为默认值吗？自定义背景图片也会清除。',
        success: (res) => {
          if (res.confirm) {
            resetSettings()
            uni.showToast({ title: '已恢复默认', icon: 'none' })
          }
        },
      })
    },
  },
}
</script>

<style>
.page { min-height: 100vh; background-color: #f7f3e8; padding: 24rpx 28rpx 0; box-sizing: border-box; }
.group { margin-bottom: 36rpx; }
.group-title { display: block; font-size: 30rpx; color: #2b2622; font-weight: bold; margin-bottom: 18rpx; }
.desc { display: block; font-size: 22rpx; color: #9a9184; line-height: 1.6; margin-top: 14rpx; }
.link { display: block; font-size: 23rpx; color: #b5352a; text-decoration: underline; margin-top: 8rpx; }
.font-grid { display: flex; flex-direction: row; flex-wrap: wrap; gap: 16rpx; }
.font-card {
  width: calc((100% - 48rpx) / 4);
  min-height: 140rpx;
  border: 2rpx solid #e2d9c8;
  border-radius: 14rpx;
  background-color: #fffdf7;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.font-card.on { border-color: #b5352a; box-shadow: 0 0 0 2rpx rgba(181,53,42,.12); }
.font-sample { font-size: 46rpx; color: #2b2622; line-height: 1.2; }
.font-name { font-size: 24rpx; color: #6b6259; margin-top: 6rpx; }
.font-note { font-size: 18rpx; color: #a89e8f; margin-top: 2rpx; transform: scale(.9); }
.paper-grid { display: flex; flex-direction: row; flex-wrap: wrap; gap: 16rpx; }
.paper-card {
  width: calc((100% - 48rpx) / 4);
  height: 116rpx;
  border: 2rpx solid #e2d9c8;
  border-radius: 14rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.paper-card.on { border-color: #b5352a !important; box-shadow: 0 0 0 2rpx rgba(181,53,42,.16); }
.paper-sample { font-size: 40rpx; line-height: 1.2; }
.paper-name { font-size: 21rpx; margin-top: 4rpx; }
.row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 18rpx 4rpx; }
.row-label { font-size: 29rpx; color: #2b2622; font-weight: bold; }
.row-desc { display: block; text-align: right; font-size: 21rpx; color: #9a9184; margin-top: -6rpx; }
.seg { display: flex; flex-direction: row; background-color: #eee8dc; border-radius: 36rpx; padding: 5rpx; }
.seg-item { padding: 10rpx 24rpx; border-radius: 32rpx; }
.seg-item text { font-size: 25rpx; color: #7a7268; }
.seg-item.on { background-color: #fffdf7; box-shadow: 0 2rpx 8rpx rgba(0,0,0,.06); }
.seg-item.on text { color: #b5352a; font-weight: bold; }
.reset-wrap { display: flex; justify-content: flex-end; padding: 12rpx 4rpx 0; }
.reset { font-size: 25rpx; color: #9a9184; text-decoration: underline; }
.divider { height: 1rpx; background-color: #e2d9c8; margin: 32rpx 0 30rpx; }
.switch-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 20rpx 4rpx; border-bottom: 1rpx solid #e8ddc9; }
.switch-text { flex: 1; margin-right: 20rpx; }
.switch-title { display: block; font-size: 29rpx; color: #2b2622; font-weight: bold; }
.switch-desc { display: block; font-size: 22rpx; color: #9a9184; line-height: 1.5; margin-top: 8rpx; }
.switch { width: 84rpx; height: 48rpx; border-radius: 24rpx; background-color: #d9d3c8; padding: 4rpx; box-sizing: border-box; flex-shrink: 0; }
.switch.on { background-color: #b5352a; }
.knob { width: 40rpx; height: 40rpx; border-radius: 50%; background-color: #fff; box-shadow: 0 2rpx 6rpx rgba(0,0,0,.15); }
.switch.on .knob { margin-left: 36rpx; }
.bottom-space { height: 160rpx; }
</style>
