<template>
  <view class="mindmap-box">
    <scroll-view v-if="ready" class="mindmap-scroll" scroll-x :scroll-left="scrollLeft" :style="{ height: heightPx }">
      <view class="mindmap-canvas" :style="{ width: widthPx, height: heightPx }">
        <view
          v-for="(e, i) in edges"
          :key="'e' + i"
          class="mm-edge"
          :style="edgeStyle(e)"
        ></view>
        <view
          v-for="n in nodes"
          :key="'n' + n.id"
          class="mm-node"
          :class="'mm-' + n.kind"
          :style="nodeStyle(n)"
        ><text class="mm-text" :style="textStyle(n)">{{ display(n.text) }}</text></view>
      </view>
    </scroll-view>
    <view v-if="ready && scrollable" class="mm-hint"><text>左右滑动查看完整导图</text></view>
  </view>
</template>

<script>
import { layoutMindmap } from '../utils/mindmap.js'
import { display } from '../utils/zh.js'

// 诗词导图：中心主题 + 彩色分支/叶子簇，向四周放射（mermaid mindmap 数据）
export default {
  props: {
    map: { type: [Object, String], default: null },
  },
  data() {
    return {
      nodes: [],
      edges: [],
      canvasW: 0,
      canvasH: 0,
      boxW: 0,
      retry: 0,
      scrollLeft: 0,
    }
  },
  computed: {
    ready() {
      return this.nodes.length > 0 && this.canvasW > 0
    },
    widthPx() {
      return this.canvasW + 'px'
    },
    heightPx() {
      return (this.canvasH || 32) + 'px'
    },
    // 画布比容器宽时横向滚动，初始滚动到中间让中心主题先出现在视野中
    scrollable() {
      return this.ready && this.canvasW > this.boxW + 2
    },
  },
  watch: {
    map: {
      handler() {
        this.$nextTick(() => {
          if (!this.boxW) this.measure()
          else this.compute()
        })
      },
      deep: true,
    },
  },
  mounted() {
    this.$nextTick(() => this.measure())
  },
  methods: {
    display,
    measure() {
      const q = uni.createSelectorQuery().in(this)
      q.select('.mindmap-box')
        .boundingClientRect((res) => {
          const w = res && res.width ? Math.floor(res.width) : 0
          if (!w) {
            if (this.retry < 10) {
              this.retry += 1
              setTimeout(() => this.measure(), 80)
            }
            return
          }
          this.boxW = w
          this.compute()
        })
        .exec()
    },
    compute() {
      if (!this.map || !this.boxW) return
      const out = layoutMindmap(this.map, { width: this.boxW })
      if (!out) {
        this.nodes = []
        this.edges = []
        return
      }
      this.nodes = out.nodes
      this.edges = out.edges
      this.canvasW = out.width
      this.canvasH = out.height
      this.scrollLeft = out.width > this.boxW ? Math.max(0, Math.round((out.width - this.boxW) / 2)) : 0
    },
    nodeStyle(n) {
      return {
        left: n.left + 'px',
        top: n.top + 'px',
        width: n.w + 'px',
        height: n.h + 'px',
        backgroundColor: n.bg,
        borderRadius: n.kind === 'root' ? '50%' : n.radius + 'px',
      }
    },
    textStyle(n) {
      return {
        fontSize: n.fs + 'px',
        lineHeight: n.lineH + 'px',
        color: n.fg,
        fontWeight: n.kind === 'leaf' ? 400 : 600,
      }
    },
    edgeStyle(e) {
      return {
        left: e.left + 'px',
        top: e.top + 'px',
        width: e.len + 'px',
        height: e.width + 'px',
        backgroundColor: e.color,
        borderRadius: e.width / 2 + 'px',
        transform: 'rotate(' + e.deg + 'deg)',
      }
    },
  },
}
</script>

<style>
.mindmap-box {
  position: relative;
  width: 100%;
  min-height: 32px;
  margin-top: 8rpx;
  box-sizing: border-box;
}
.mindmap-scroll {
  width: 100%;
  white-space: nowrap;
}
.mindmap-canvas {
  position: relative;
  display: inline-block;
  vertical-align: top;
  white-space: normal;
  box-sizing: border-box;
}
.mm-edge {
  position: absolute;
  z-index: 1;
  transform-origin: 0 50%;
  pointer-events: none;
}
.mm-node {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.mm-text {
  display: block;
  max-width: 100%;
  text-align: center;
  white-space: pre-line;
  word-break: break-all;
  overflow-wrap: break-word;
}
.mm-hint {
  margin-top: 6rpx;
  text-align: center;
}
.mm-hint text {
  font-size: 20rpx;
  color: #a89e8f;
}
</style>
