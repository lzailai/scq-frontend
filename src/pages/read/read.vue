<template>
  <view class="rd-page" :style="themeVars">
    <!-- 工具栏：模式 / 排版 / 拼音 -->
    <view class="toolbar">
      <view class="rd-seg">
        <view
          v-for="m in modes"
          :key="m.key"
          class="rd-seg-item"
          :class="{ on: viewMode === m.key }"
          @tap="switchMode(m.key)"
        ><text>{{ m.label }}</text></view>
      </view>
      <view class="rd-seg">
        <view
          v-for="l in layouts"
          :key="l.key"
          class="rd-seg-item"
          :class="{ on: layout === l.key }"
          @tap="switchLayout(l.key)"
        ><text>{{ l.label }}</text></view>
      </view>
      <view class="pinyin-toggle" :class="{ on: showPinyin }" @tap="togglePinyin">
        <text>拼音</text>
      </view>
    </view>

    <!-- 背诵子模式：全部露出 / 全部遮住 / 提示首字 -->
    <view v-if="viewMode === 'recite'" class="recite-subs">
      <view class="recite-sub" :class="{ on: reciteSub === 'show' }" @tap="setReciteSub('show')"><text>全部露出</text></view>
      <view class="recite-sub" :class="{ on: reciteSub === 'hide' }" @tap="setReciteSub('hide')"><text>全部遮住</text></view>
      <view class="recite-sub" :class="{ on: reciteSub === 'hint' }" @tap="setReciteSub('hint')"><text>提示首字</text></view>
    </view>

    <!-- 默写难度：简单 / 普通 / 全默，换一批，已填计数 -->
    <view v-if="viewMode === 'dictate'" class="dictate-bar">
      <view class="rd-seg dictate-seg">
        <view class="rd-seg-item" :class="{ on: dictateLevel === 'easy' }" @tap="setDictateLevel('easy')"><text>简单</text></view>
        <view class="rd-seg-item" :class="{ on: dictateLevel === 'normal' }" @tap="setDictateLevel('normal')"><text>普通</text></view>
        <view class="rd-seg-item" :class="{ on: dictateLevel === 'all' }" @tap="setDictateLevel('all')"><text>全默</text></view>
      </view>
      <view class="reshuffle" @tap="reshuffleDictate"><text>换一批</text></view>
      <text class="dictate-stat">{{ dictPhase === 'graded' ? '已批改' : '已填 ' + filledCount + ' / ' + blanks.length }}</text>
    </view>

    <!-- 诗卡 -->
    <view class="rd-poem-card" :class="'layout-' + layout" :style="cardStyle">
      <view v-if="settings.paper === 'custom' && settings.paperImage" class="rd-paper-photo" :style="{ backgroundImage: 'url(' + settings.paperImage + ')' }"></view>
      <!-- 横排 / 田字格 -->
      <block v-if="layout !== 'v'">
        <view class="title-wrap">
          <text v-if="showPinyin" class="title-py">{{ titlePy }}</text>
          <text class="rd-poem-title" :style="{ fontSize: titleFont + 'rpx' }">{{ display(poem.t) }}</text>
          <text class="rd-poem-author">〔{{ poem.d }}〕{{ display(poem.a) }}</text>
        </view>
        <view class="lines" :style="{ fontSize: scaledFont + 'rpx' }">
          <view
            v-for="(line, li) in lineClauses"
            :key="li"
            class="line-group"
            :class="{ nowrap: isElementMode, 'grid-row': layout === 'g' }"
            :style="{ marginBottom: layout === 'g' ? (isElementMode ? gridGap + 'rpx' : '0rpx') : lineGap + 'rpx' }"
          >
            <view
              v-for="(cl, k) in line"
              :key="k"
              class="clause"
              :style="layout === 'g' && !isElementMode ? { marginBottom: gridGap + 'rpx' } : {}"
            >
              <view
                v-for="item in cl.cells"
                :key="item.ci"
                class="char"
                :class="{ grid: layout === 'g', punct: isPunct(item.c), blank: isBlank(li, item.ci), 'dict-fill': isDictFilled(li, item.ci), cur: isCurBlank(li, item.ci), right: isRight(li, item.ci), wrong: isWrong(li, item.ci), hide: isHidden(li, item.ci) }"
                :style="layout === 'g' ? { width: gridCell + 'rpx' } : { width: cellW + 'rpx' }"
                @tap="onChar(li, item.ci)"
              >
                <text v-if="isWrong(li, item.ci)" class="correct-hint">{{ rightAnswer(li, item.ci) }}</text>
                <block v-if="layout === 'g'">
                  <view v-if="showPinyin" class="py" :style="{ height: gridPy + 'rpx', lineHeight: gridPy + 'rpx', fontSize: Math.round(17 * pyScale) + 'rpx' }"><text>{{ (item.c.py && !isPunct(item.c)) ? item.c.py : '' }}</text></view>
                  <view class="hz" :style="{ width: gridCell + 'rpx', height: gridCell + 'rpx', lineHeight: gridCell + 'rpx', fontSize: gridFont + 'rpx' }"><text>{{ displayChar(li, item.ci, item.c) }}</text></view>
                  <text v-if="pzAt(li, item.ci)" class="pz" :class="pzClass(li, item.ci)">{{ pzLabel(li, item.ci) }}</text>
                </block>
                <block v-else>
                  <text v-if="showPinyin && item.c.py && !isPunct(item.c)" class="py" :style="{ fontSize: pyFont + 'rpx' }">{{ item.c.py }}</text>
                  <text class="hz">{{ displayChar(li, item.ci, item.c) }}</text>
                  <text v-if="pzAt(li, item.ci)" class="pz" :class="pzClass(li, item.ci)">{{ pzLabel(li, item.ci) }}</text>
                </block>
              </view>
            </view>
          </view>
        </view>
      </block>
      <!-- 竖排：从右往左，题目列在最右，每句一列依次向左；带拼音时汉字列右侧单列拼音 -->
      <block v-else>
        <view class="vwrap" :class="{ ltr: settings.verticalDir === 'ltr' }">
          <view class="vside">
            <view class="vchars">
              <view v-for="(c, i) in titleChars" :key="i" class="vchar" :style="{ width: vCharSize + 'rpx', height: vCharSize + 'rpx' }">
                <text class="vtitle-hz" :style="{ fontSize: vTitleFont + 'rpx' }">{{ c.ch }}</text>
              </view>
              <text class="vauthor">〔{{ poem.d }}〕{{ display(poem.a) }}</text>
            </view>
            <view v-if="showPinyin" class="vpys">
              <text v-for="(c, i) in titleChars" :key="i" class="vpy" :style="{ height: vCharSize + 'rpx', lineHeight: vCharSize + 'rpx', fontSize: pyFont + 'rpx' }">{{ c.py }}</text>
            </view>
          </view>
          <view v-for="(col, vi) in vCols" :key="vi" class="vcol" :style="vcolStyle(col)">
            <view class="vchars">
              <view
                v-for="item in col.cells"
                :key="item.ci"
                class="vchar"
                :class="{ blank: isBlank(col.li, item.ci), 'dict-fill': isDictFilled(col.li, item.ci), cur: isCurBlank(col.li, item.ci), right: isRight(col.li, item.ci), wrong: isWrong(col.li, item.ci), hide: isHidden(col.li, item.ci) }"
                :style="{ width: vCharSize + 'rpx', height: vCharSize + 'rpx' }"
                @tap="onChar(col.li, item.ci)"
              >
                <text v-if="isWrong(col.li, item.ci)" class="vcorrect-hint">{{ rightAnswer(col.li, item.ci) }}</text>
                <text class="vhz" :style="{ fontSize: vHzFont + 'rpx' }">{{ displayChar(col.li, item.ci, item.c) }}</text>
                <text v-if="pzAt(col.li, item.ci)" class="vpz" :class="pzClass(col.li, item.ci)">{{ pzLabel(col.li, item.ci) }}</text>
              </view>
            </view>
            <view v-if="showPinyin" class="vpys">
              <text v-for="item in col.cells" :key="item.ci" class="vpy" :style="{ height: vCharSize + 'rpx', lineHeight: vCharSize + 'rpx', fontSize: pyFont + 'rpx' }">{{ (item.c.py && !isPunct(item.c)) ? item.c.py : '' }}</text>
            </view>
          </view>
        </view>
      </block>
      <view class="rd-seal"><text>{{ display(poem.type || '诗') }}</text></view>
    </view>
    <view v-if="pzEnabled" class="pz-legend"><text>平 平声 · 仄 仄声 · 入 入声（按仄） 参考</text></view>

    <!-- 默写批改结果：填完后显示在原页面诗卡下方 -->
    <view v-if="viewMode === 'dictate' && dictPhase === 'graded'" class="grade-card">
      <view class="dictate-result">
        <view class="score-wrap">
          <text class="score-num">{{ dictScore }}</text>
          <text class="score-unit">分</text>
          <text class="score-detail">· 对 {{ dictOk }} / {{ blankList.length }}</text>
        </view>
        <text class="score-comment">{{ dictComment }}</text>
      </view>
    </view>

    <!-- 四个操作 -->
    <view class="ops">
      <view class="op" @tap="toggleFav">
        <text class="op-ico" :class="{ faved }">{{ faved ? '★' : '☆' }}</text>
        <text class="op-label" :class="{ faved }">{{ faved ? '已收藏' : '收藏' }}</text>
      </view>
      <view class="op" :class="{ 'op-recited': isReciteActive }" @tap="toggleRecite">
        <view class="op-ico" :class="{ due: isReciteDue }">{{ reciteIcon }}</view>
        <text class="op-label" :class="{ due: isReciteDue }">{{ reciteLabel }}</text>
      </view>
      <view class="op" @tap="toggleRead">
        <text class="op-ico" :class="{ speaking }">{{ speaking ? '■' : '♪' }}</text>
        <text class="op-label" :class="{ speaking }">{{ speaking ? '停止' : '朗读' }}</text>
      </view>
      <view class="op" @tap="openShare">
        <text class="op-ico">▣</text>
        <text class="op-label">分享卡</text>
      </view>
    </view>

    <!-- 朗读时展开语速选择（对齐吟诗项目交互） -->
    <view v-if="speaking" class="speed-bar">
      <text class="speed-label">语速</text>
      <view class="speed-seg">
        <view
          v-for="s in speeds"
          :key="s.key"
          class="speed-opt"
          :class="{ active: settings.readSpeed === s.key }"
          @tap="setSpeed(s.key)"
        >
          <text>{{ s.label }}</text>
        </view>
      </view>
    </view>

    <!-- 默写作答弹窗：仅选字阶段浮在最顶层；填完自动收起，批改结果回到原页面 -->
    <view v-if="viewMode === 'dictate' && dictPadOpen && dictPhase === 'filling'" class="dict-mask" @tap="closeDictPad">
      <view class="dictate-pad" @tap.stop>
        <view class="dictate-hint" :class="{ 'has-py': showPinyin }">
          <view v-for="(hc, hi) in hintChars" :key="hi" class="hint-col">
            <text v-if="showPinyin" class="hint-py">{{ hc.py || '' }}</text>
            <text class="hint-char" :class="hc.cls">{{ display(hc.ch) }}</text>
          </view>
        </view>
        <view v-if="curBlankObj" class="dictate-opts">
          <view
            v-for="(ch, i) in curBlankObj.options"
            :key="i"
            class="dictate-opt"
            @tap="pickOption(ch)"
          ><text>{{ ch }}</text></view>
        </view>
        <view class="dictate-tip"><text>选出空格里的字</text></view>
      </view>
    </view>

    <!-- 折叠区：释义 / 注释 / 作者 / 背景 / 鉴赏 / 归纳 / 导图 / 出处 / K12出处 -->
    <view class="sections">
      <view v-for="sec in sections" :key="sec.key" class="sec">
        <view class="sec-head" @tap="toggleSec(sec.key)">
          <text class="sec-title">{{ sec.title }}</text>
          <text class="sec-arrow">{{ open[sec.key] ? '−' : '+' }}</text>
        </view>
        <view v-if="open[sec.key]" class="sec-body">
          <block v-if="sec.key === 'ci'">
            <view v-for="(it, i) in ciList" :key="i" class="ci-row">
              <text class="ci-word">{{ it.w }}</text>
              <text class="ci-colon">：</text>
              <text class="ci-desc">{{ display(it.m) }}</text>
            </view>
            <view v-if="errList.length" class="sub-block">
              <text class="sub-title">容易读错的音</text>
              <view v-for="(e, i) in errList" :key="i" class="ci-row">
                <text class="ci-desc">· {{ display(e) }}</text>
              </view>
            </view>
          </block>
          <block v-else-if="sec.key === 'yi'">
            <view v-if="note.ti" class="ci-row">
              <text class="ci-word">题目</text>
              <text class="ci-colon">：</text>
              <text class="ci-desc">{{ display(note.ti) }}</text>
            </view>
            <text v-if="sec.body" class="sec-text">{{ display(sec.body) }}</text>
          </block>
          <block v-else-if="sec.key === 'map'">
            <MindMap v-if="note.map" :map="note.map" />
          </block>
          <block v-else>
            <text v-if="sec.body" class="sec-text">{{ display(sec.body) }}</text>
          </block>
        </view>
      </view>
    </view>

    <!-- 上一首 / 下一首 -->
    <view class="pager">
      <view class="pager-btn" @tap="prev"><text>‹ 上一首</text></view>
      <view class="pager-btn" @tap="next"><text>下一首 ›</text></view>
    </view>

    <view class="rd-bottom-space"></view>

    <confirm-modal
      :show="confirmOpen"
      title="取消背会"
      content="取消后将从「背会了」列表移除，并清空复习进度，确定吗？"
      confirm-text="取消背会"
      cancel-text="保留"
      @confirm="confirmRemoveRecite"
      @cancel="confirmOpen = false"
    />

  </view>
</template>

<script>
import poems from '../../data/poems.json'
import notesData from '../../data/notes.json'
import poetsData from '../../data/poets.json'
import readings from '../../data/readings.json'
import { annotatePoem, annotateLine, loadFixes, splitClauses, clauseRanges } from '../../utils/pinyin.js'
import { settings, fontFamily, paperTheme, uiTheme, uiCtrlVars, FONT_SCALE, PY_SCALE, SPACE_SCALE, applyNavBar } from '../../utils/settings.js'
import { display } from '../../utils/zh.js'
import { isJinti, pingzeLines } from '../../utils/pingze.js'
import { SPEED_OPTIONS, startRead, stopRead, setReadSpeed } from '../../utils/speech.js'
import { reciteState, markRecited, markReviewed, removeRecite, checkInToday, todayYmd } from '../../utils/records.js'
import MindMap from '../../components/MindMap.vue'
import ConfirmModal from '../../components/ConfirmModal.vue'

const MODES = [
  { key: 'read', label: '读' },
  { key: 'recite', label: '背' },
  { key: 'dictate', label: '默' },
]
const LAYOUTS = [
  { key: 'h', label: '横排' },
  { key: 'v', label: '竖排' },
  { key: 'g', label: '田字格' },
]
const FAV_KEY = 'scq_fav'


export default {
  components: { MindMap, ConfirmModal },
  data() {
    return {
      settings,
      display,
      modes: MODES,
      layouts: LAYOUTS,
      poem: { t: '', a: '', d: '', type: '诗', lines: [] },
      ann: { lines: [] },
      titlePy: '',
      titleChars: [],
      maxClauseLen: 6,
      maxLineLen: 6,
      pool: [],
      cur: 0,
      viewMode: 'read',
      reciteSub: 'hide',
      confirmOpen: false,
      dictateLevel: 'easy',
      layout: 'h',
      layoutBeforeGrid: 'h',
      lastReadingOpts: { textbook: settings.textbookFix, recite: settings.reciteOld },
      showPinyin: false,
      open: { yi: true, ci: false, author: false, bei: false, qing: false, sum: false, map: false, source: false, k12: false },
      revealed: [],
      blanks: [],
      blankList: [],
      curBlank: 0,
      dictPhase: 'filling',
      dictPadOpen: false,
      faved: false,
      recited: false,
      reciteStatus: 'new',
      reciteStage: 0,
      reviewPass: null, // 本次复习过关记录 { date, way }，仅当天有效，不写入存储
      speaking: false,
      speeds: SPEED_OPTIONS,
    }
  },
  computed: {
    key() {
      return `${this.poem.t}|${this.poem.a}`
    },
    // 当天是否已通过朗读 / 背诵 / 默写任一关，只有过关后才解锁「完成复习」
    isRecitePassed() {
      return this.reciteStatus === 'due' && !!this.reviewPass && this.reviewPass.date === todayYmd()
    },
    // 背会 / 复习状态：未背会 → 背会了；到期未过关 → ★ 待复习；过关 → 完成复习；
    // 首次背会未到期 → 已背会，复习过未到期 → 已复习；5 次完成 → 已掌握
    reciteLabel() {
      if (this.reciteStatus === 'due') return this.isRecitePassed ? '完成复习' : '待复习'
      if (this.reciteStatus === 'wait') return this.reciteStage > 0 ? '已复习' : '已背会'
      return { new: '背会了', done: '已掌握' }[this.reciteStatus] || '背会了'
    },
    reciteIcon() {
      if (this.reciteStatus === 'due') return this.isRecitePassed ? '✓' : '★'
      return this.reciteStatus === 'new' ? '☐' : '✓'
    },
    isReciteDue() {
      return this.reciteStatus === 'due'
    },
    // 已背会 / 已复习 / 已掌握：采用红色激活态（浅底框 + 红底白勾 + 红字）
    isReciteActive() {
      return this.reciteStatus === 'wait' || this.reciteStatus === 'done'
    },
    // 诗文正文所用字体（来自设置页）；H5 使用包内自托管子集字体，小程序为系统字体族兜底
    poemFont() {
      return fontFamily()
    },
    // 平仄标注：仅五七言绝句/律诗，且设置开启（按分句判断句数与字数）
    pzEnabled() {
      return !!(settings.pingze && isJinti(this.clauseTexts))
    },
    // 这首诗全部分句文本（不分行，用于判体 / 分享卡折行）
    clauseTexts() {
      return (this.poem.lines || []).reduce((arr, line) => arr.concat(splitClauses(line)), [])
    },
    // 语义行 → 分句 → 字（单元格保留在语义行内的原始下标 ci，默写/点按/平仄都用它）
    lineClauses() {
      return (this.ann.lines || []).map((line, li) => clauseRanges(line).map((r) => ({
        li,
        start: r[0],
        end: r[1],
        cells: line.slice(r[0], r[1]).map((c, i) => ({ c, ci: r[0] + i })),
      })))
    },
    // 竖排列：按数据一行时每个元素一列；自动折行时每个分句一列（k>0 是同行的后续分句，列距收紧）
    vCols() {
      const out = []
      if (this.isElementMode) {
        this.lineClauses.forEach((line) => {
          if (!line.length) return
          const cells = line.reduce((arr, cl) => arr.concat(cl.cells), [])
          out.push({ li: line[0].li, start: line[0].start, end: line[line.length - 1].end, cells, k: 0 })
        })
        return out
      }
      this.lineClauses.forEach((line) => {
        line.forEach((cl, k) => out.push({ li: cl.li, start: cl.start, end: cl.end, cells: cl.cells, k }))
      })
      return out
    },
    // 每个分句的首个汉字格 key（背诵「提示首字」每句露一字）
    hintFirstKeys() {
      const map = {}
      this.lineClauses.forEach((line) => {
        line.forEach((cl) => {
          const first = cl.cells.find((it) => it.c.isHan)
          if (first) map[this.cellKey(cl.li, first.ci)] = true
        })
      })
      return map
    },
    pzLines() {
      return this.pzEnabled ? pingzeLines(this.ann.lines) : []
    },
    // 纸面主题：页面底色 + 诗卡用色通过 CSS 变量下发
    // 诗卡主题：paper=follow 时跟随界面主题
    theme() {
      return paperTheme()
    },
    // 界面主题：作用于页面与所有非诗卡控件
    uiT() {
      return uiTheme()
    },
    themeVars() {
      const t = this.uiT
      const vars = {
        backgroundColor: t.page,
        '--scq-bg': t.bg,
        '--scq-ink': t.ink,
        '--scq-sub': t.sub,
        '--scq-line': t.line,
        ...uiCtrlVars(),
      }
      if (settings.uiPaperImage) {
        vars.backgroundImage = `url(${settings.uiPaperImage})`
        vars.backgroundSize = 'cover'
        vars.backgroundPosition = 'center'
        vars.backgroundRepeat = 'no-repeat'
        vars.backgroundAttachment = 'fixed'
      }
      return vars
    },
    cardStyle() {
      const t = this.theme
      return {
        fontFamily: this.poemFont,
        backgroundColor: t.bg,
        borderColor: t.line,
        color: t.ink,
        // 诗卡内部文字就近取纸面色，不受页面默认色影响
        '--scq-bg': t.bg,
        '--scq-ink': t.ink,
        '--scq-sub': t.sub,
        '--scq-line': t.line,
      }
    },
    // 分行方式：element 按数据一行（一个 lines 元素独占一行）/ flow 自动折行（按最长分句定字号，放不下折行）
    isElementMode() {
      return settings.lineMode !== 'flow'
    },
    // 定字号的基准长度：按数据一行时看最长整行，自动折行时看最长分句
    lineUnit() {
      return this.isElementMode ? this.maxLineLen : this.maxClauseLen
    },
    lineFont() {
      return Math.max(24, Math.min(68, Math.floor(464 / this.lineUnit)))
    },
    // 字号 / 拼音 / 行距档位：由设置页控制，随设置对象响应式更新
    fontScale() { return FONT_SCALE[settings.fontSize] || 1 },
    pyScale() { return PY_SCALE[settings.pinyinSize] || 1 },
    spaceScale() { return SPACE_SCALE[settings.lineSpacing] || 1 },
    scaledFont() {
      const limit = Math.max(24, Math.floor(516 / this.lineUnit))
      return Math.min(Math.round(this.lineFont * this.fontScale), limit)
    },
    cellW() { return Math.round(this.scaledFont * 1.2) },
    // 田字格：按数据一行时一行格子要放下最长元素，超出则整行按比例缩小格子
    gridCell() {
      const base = Math.round(76 * this.fontScale)
      if (!this.isElementMode) return base
      return Math.min(base, Math.max(28, Math.floor(620 / this.maxLineLen)))
    },
    gridFont() {
      if (!this.isElementMode) return Math.round(54 * this.fontScale)
      return Math.round((this.gridCell * 54) / 76)
    },
    pyFont() { return Math.round(18 * this.pyScale) },
    gridPy() { return Math.round(34 * this.pyScale) },
    lineGap() { return Math.round(20 * this.spaceScale) },
    gridGap() { return Math.round(16 * this.spaceScale) },
    vGap() { return Math.round(14 * this.spaceScale) },
    vCharSize() { return Math.round(54 * this.fontScale) },
    vHzFont() { return Math.round(36 * this.fontScale) },
    titleFont() { return Math.round(46 * this.fontScale) },
    vTitleFont() { return Math.round(34 * this.fontScale) },
    // 默写已填的空格数
    filledCount() {
      return this.blankList.filter((b) => b.filled).length
    },
    // 批改：答对数
    dictOk() {
      return this.blankList.filter((b) => b.filled === b.ans).length
    },
    // 批改：分数（百分制）
    dictScore() {
      return this.blankList.length ? Math.round((this.dictOk / this.blankList.length) * 100) : 0
    },
    // 批改：评语
    dictComment() {
      if (this.dictScore === 100) return '全对，太棒了！'
      if (this.dictScore >= 80) return '很不错，再巩固一下'
      return '多读几遍再来'
    },
    // 当前正在作答的空格对象 { key, li, ci, ans, options, filled }
    curBlankObj() {
      if (this.dictPhase !== 'filling') return null
      // 作答阶段允许定位到已填空（点击已填字重新修改），直接以 curBlank 指向为准
      const cur = this.blankList[this.curBlank]
      if (cur) return cur
      const next = this.blankList.findIndex((b) => !b.filled)
      return next < 0 ? null : this.blankList[next]
    },
    // 当前空所在句：逐字渲染，挖空位占 1 个汉字宽（与诗卡一致），当前空粉色块、其余空虚线
    hintChars() {
      const b = this.curBlankObj
      if (!b) return []
      const line = this.ann.lines[b.li] || []
      const start = b.start != null ? b.start : 0
      const end = b.end != null ? b.end : line.length
      return line.slice(start, end).map((c, i) => {
        const ci = start + i
        const blank = this.blankAt(b.li, ci)
        // 拼音是提示不是作答项：挖空位也保留完整拼音，低年级靠拼音回想汉字
        const py = c.py || ''
        if (!blank) return { ch: display(c.char), py, cls: '' }
        // 已填重选的当前字：保留原字，红色字 + 红色虚线（与诗卡已填字一致，不用粉底）
        if (blank.filled) return { ch: blank.filled, py, cls: blank === b ? 'hint-cur-filled' : 'hint-filled' }
        // 未填的当前字：与其它空格一样是「空白 + 红色虚线」
        return { ch: '　', py, cls: blank === b ? 'hint-cur-blank' : 'hint-blank' }
      })
    },
    note() {
      return notesData.notes[this.key] || {}
    },
    poetBio() {
      const p = poetsData.poets[this.poem.a]
      return p ? display(p.bio || '') : ''
    },
    ciList() {
      const ci = this.note.ci || {}
      return Object.keys(ci).map((w) => ({ w: display(w), m: display(ci[w]) }))
    },
    // 易错读音（数据可选字段 err），无则返回空数组
    errList() {
      return Array.isArray(this.note.err) ? this.note.err.map(display) : []
    },
    k12Source() {
      // 教材出处：优先数据里的完整 k12 字段，其次「学段 · 年级」，无则空
      if (this.note.k12) return display(this.note.k12)
      if (this.poem.tb) {
        return display([this.poem.stage, this.poem.grade].filter(Boolean).join(' · ') || '课本必背')
      }
      return ''
    },
    sections() {
      return [
        { key: 'yi', title: '释义', body: display(this.note.yi || '') },
        { key: 'ci', title: '注释', body: '' },
        { key: 'author', title: '作者', body: this.poetBio || '' },
        { key: 'bei', title: '背景', body: display(this.note.bei || '') },
        { key: 'qing', title: '鉴赏', body: display(this.note.qing || '') },
        { key: 'sum', title: '归纳', body: display(this.note.sum || '') },
        { key: 'map', title: '导图', body: '' },
        { key: 'source', title: '出处', body: display(this.note.source || '') },
        { key: 'k12', title: 'K12出处', body: this.k12Source },
      ]
    },
  },
  onShow() {
    applyNavBar()
    this.loadState()
    if (settings.textbookFix !== this.lastReadingOpts.textbook || settings.reciteOld !== this.lastReadingOpts.recite) {
      this.lastReadingOpts = { textbook: settings.textbookFix, recite: settings.reciteOld }
      this.loadPoem()
    }
  },
  onHide() {
    stopRead()
    this.speaking = false
  },
  onUnload() {
    stopRead()
    this.speaking = false
  },
  onLoad(options) {
    loadFixes(readings)
    // 课本诗优先、其余诗兜底：读页应能打开任意一首，上下首翻页也连贯。
    this.pool = poems.slice().sort((a, b) => (b.tb ? 1 : 0) - (a.tb ? 1 : 0))
    const key = this.decode(options.key || '')
    let idx = this.pool.findIndex((p) => `${p.t}|${p.a}` === key)
    if (idx < 0) idx = 0
    this.cur = idx
    this.loadPoem()
    this.loadState()
    uni.setNavigationBarTitle({ title: this.poem.t || '读诗' })
  },
  methods: {
    decode(s) {
      try { return decodeURIComponent(s) } catch (e) { return s }
    },
    loadPoem() {
      this.reviewPass = null
      const src = this.pool[this.cur]
      // 吟诗方案：数据行保持语义行不拆，注音按整行做（保留跨逗号语境），
      // 展示时再按分句切分：横排宽度决定一行放几个分句，竖排/田字格一分句一列/一行。
      this.poem = { ...src }
      this.ann = annotatePoem({ ...src }, { textbook: settings.textbookFix, recite: settings.reciteOld })
      try {
        const tAnn = annotateLine(src.t, { textbook: settings.textbookFix, recite: settings.reciteOld })
        this.titleChars = tAnn.map((c) => ({ ch: display(c.char), py: c.py || '' }))
        this.titlePy = tAnn.map((c) => c.py).filter(Boolean).join(' ')
      } catch (e) {
        this.titleChars = Array.from(src.t || '').map((ch) => ({ ch: display(ch), py: '' }))
        this.titlePy = ''
      }
      const clauses = src.lines.reduce((arr, l) => arr.concat(splitClauses(l)), [])
      const maxClauseLen = clauses.reduce((m, cl) => Math.max(m, Array.from(cl).length), 1)
      this.maxClauseLen = maxClauseLen
      // 最长整行长度（按数据一行模式定字号用）
      this.maxLineLen = src.lines.reduce((m, l) => Math.max(m, Array.from(l).length), 1)
      this.resetModes()
    },
    resetModes() {
      this.revealed = []
      this.blanks = []
      this.blankList = []
      this.curBlank = 0
      this.dictPhase = 'filling'
      if (this.viewMode === 'recite') {
        // 背诵：默认全部遮住，点字揭示
      } else if (this.viewMode === 'dictate') {
        // 默写（对齐吟诗原作）：每个分句挖 1-2 个连续的字
        // 简单=每句1字；普通=五/七言有概率挖2字；全默=整句全空；「换一批」重新随机
        const set = []
        const list = []
        this.lineClauses.forEach((clauses) => {
          clauses.forEach((cl) => {
            const line = this.ann.lines[cl.li]
            const hs = cl.cells.filter((it) => it.c.isHan).map((it) => it.ci)
            if (!hs.length) return
            let len = 1
            if (this.dictateLevel === 'all') len = hs.length
            else if (this.dictateLevel === 'normal' && hs.length >= 5 && Math.random() < 0.6) len = 2
            len = Math.min(len, hs.length)
            // 取连续 len 个汉字（原作是「连在一起的字」），只在当前分句内挖
            const st = Math.floor(Math.random() * (hs.length - len + 1))
            hs.slice(st, st + len).forEach((ci) => {
              const key = this.cellKey(cl.li, ci)
              set.push(key)
              list.push({ key, li: cl.li, ci, start: cl.start, end: cl.end, ans: line[ci].char, options: this.makeOptions(line[ci].char), filled: '' })
            })
          })
        })
        this.blanks = set
        this.blankList = list
        // 进入/重置默写时不自动弹窗；只有点诗卡里想填的字才弹出候选字面板
        this.dictPadOpen = false
      }
    },
    // 生成 4 个候选字：1 个正确答案 + 3 个从本诗抽取的干扰字，打乱顺序
    makeOptions(ans) {
      const pool = []
      this.ann.lines.forEach((line) => {
        line.forEach((c) => {
          if (c.isHan && c.char !== ans && pool.indexOf(c.char) === -1) pool.push(c.char)
        })
      })
      for (let k = pool.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1))
        const tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp
      }
      const opts = [ans].concat(pool.slice(0, 3))
      for (let k = opts.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1))
        const tmp = opts[k]; opts[k] = opts[j]; opts[j] = tmp
      }
      return opts
    },
    setDictateLevel(level) {
      if (this.dictateLevel === level) return
      this.dictateLevel = level
      this.resetModes()
    },
    reshuffleDictate() {
      this.resetModes()
    },
    isPunct(c) {
      return !c.isHan && !c.miss
    },
    // 平仄：默写未填的空格不显示，避免泄题
    pzAt(li, ci) {
      if (!this.pzEnabled || (this.viewMode === 'dictate' && this.isBlank(li, ci))) return ''
      return (this.pzLines[li] || [])[ci] || ''
    },
    pzLabel(li, ci) {
      return { p: '平', z: '仄', r: '入' }[this.pzAt(li, ci)] || ''
    },
    pzClass(li, ci) {
      return 'pz-' + this.pzAt(li, ci)
    },
    cellKey(li, ci) {
      return `${li}-${ci}`
    },
    // 竖排列间距：语义行之间用 vGap，同一行内的分句列挨得近一些
    vcolStyle(col) {
      const gap = col.k === 0 ? this.vGap : Math.max(4, Math.round(this.vGap * 0.35))
      return this.settings.verticalDir === 'ltr' ? { marginRight: gap + 'rpx' } : { marginLeft: gap + 'rpx' }
    },
    // 定位某个格子对应的空格对象
    blankAt(li, ci) {
      const k = this.cellKey(li, ci)
      return this.blankList.find((b) => b.key === k) || null
    },
    // 未填的空格：显示占位（虚线/方框）
    isBlank(li, ci) {
      if (this.viewMode !== 'dictate') return false
      const b = this.blankAt(li, ci)
      return !!(b && !b.filled)
    },
    // 当前正在作答的空：浅粉色高亮（仅作答阶段且已点开某个空时；刚进入默写未选字前所有空统一为空白 + 红色虚线）
    isCurBlank(li, ci) {
      if (!this.dictPadOpen) return false
      const b = this.curBlankObj
      return !!(b && this.viewMode === 'dictate' && b.li === li && b.ci === ci)
    },
    // 作答阶段已填入字的空：标记为红字 + 下划线，可点击重新修改
    isDictFilled(li, ci) {
      if (this.viewMode !== 'dictate' || this.dictPhase !== 'filling') return false
      const b = this.blankAt(li, ci)
      return !!(b && b.filled)
    },
    // 批改：填对的空
    isRight(li, ci) {
      if (this.viewMode !== 'dictate' || this.dictPhase !== 'graded') return false
      const b = this.blankAt(li, ci)
      return !!(b && b.filled === b.ans)
    },
    // 批改：填错的空
    isWrong(li, ci) {
      if (this.viewMode !== 'dictate' || this.dictPhase !== 'graded') return false
      const b = this.blankAt(li, ci)
      return !!(b && b.filled && b.filled !== b.ans)
    },
    // 填错时浮现的正确答案
    rightAnswer(li, ci) {
      const b = this.blankAt(li, ci)
      return b ? display(b.ans) : ''
    },
    isHidden(li, ci) {
      if (this.viewMode !== 'recite') return false
      if (this.reciteSub === 'show') return false
      if (this.revealed.indexOf(this.cellKey(li, ci)) !== -1) return false
      if (this.reciteSub === 'hint') {
        if (this.hintFirstKeys[this.cellKey(li, ci)]) return false
      }
      return true
    },
    setReciteSub(sub) {
      this.reciteSub = sub
      this.revealed = []
      if (sub === 'show') this.markReviewPass('背诵')
    },
    displayChar(li, ci, c) {
      if (this.viewMode === 'dictate') {
        const b = this.blankAt(li, ci)
        if (b) {
          // 未填：一律用空白占位（横排 / 竖排配红色虚线，田字格只留空田字格，不再放方框）；已填：显示用户填的字（批改后着色）
          return b.filled ? b.filled : '　'
        }
      }
      if (this.isHidden(li, ci)) return c.isHan ? '○' : display(c.char)
      return display(c.char)
    },
    onChar(li, ci) {
      if (this.viewMode === 'read') return
      const k = this.cellKey(li, ci)
      if (this.viewMode === 'recite') {
        // 背诵：点字显示/隐藏原文
        const i = this.revealed.indexOf(k)
        if (i >= 0) this.revealed.splice(i, 1)
        else this.revealed.push(k)
        this.checkRecitePass()
      }
      // 默写：作答阶段点空格（未填或已填）切换到该空，并弹出候选字面板，已填的可重选修改
      else if (this.viewMode === 'dictate' && this.dictPhase === 'filling') {
        const idx = this.blankList.findIndex((b) => b.key === k)
        if (idx >= 0) {
          this.curBlank = idx
          this.dictPadOpen = true
        }
      }
    },
    // 复习过关：仅当天首次触发，解锁读页「完成复习」按钮，不改动复习队列
    markReviewPass(way) {
      if (this.reciteStatus !== 'due' || this.isRecitePassed) return
      this.reviewPass = { date: todayYmd(), way }
      uni.showToast({ title: `${way}过关，点「完成复习」记录进度`, icon: 'none' })
    },
    // 背诵模式：全部汉字都已露出（逐字揭示 / 提示首字后补齐 / 全部露出），视为背诵过关
    checkRecitePass() {
      if (this.viewMode !== 'recite' || this.reciteStatus !== 'due' || this.isRecitePassed) return
      let total = 0
      let shown = 0
      this.ann.lines.forEach((line, li) => {
        line.forEach((c, ci) => {
          if (!c.isHan) return
          total++
          if (!this.isHidden(li, ci)) shown++
        })
      })
      if (total > 0 && shown >= total) this.markReviewPass('背诵')
    },
    // 收起默写面板，回到原页面
    closeDictPad() {
      this.dictPadOpen = false
    },
    // 默写：选一个候选字填入当前空（不即时判对错，全部填完统一批改）
    pickOption(ch) {
      if (this.dictPhase !== 'filling') return
      const b = this.curBlankObj
      if (!b) return
      b.filled = ch
      // 自动跳到下一个未填的空；全部填完则进入批改
      const next = this.blankList.findIndex((x) => !x.filled)
      if (next < 0) {
        // 全部填完：收起弹窗，字回填到诗卡，批改着色与分数条回到原页面显示
        this.dictPhase = 'graded'
        this.dictPadOpen = false
        // 默写达到 80 分及以上，当天算打卡；若处于待复习，同时视为复习过关
        if (this.blankList.length && this.dictOk / this.blankList.length >= 0.8) {
          checkInToday()
          this.markReviewPass('默写')
        }
      } else {
        this.curBlank = next
      }
    },
    // 批改后重来一次
    dictAgain() {
      this.resetModes()
    },
    switchMode(m) {
      if (this.viewMode === m) return
      this.viewMode = m
      if (m === 'recite') this.reciteSub = 'hide'
      this.resetModes()
      const tip = { read: '阅读模式', recite: '背诵模式', dictate: '默写模式' }[m]
      uni.showToast({ title: tip, icon: 'none' })
    },
    switchLayout(l) {
      if (l === 'g') {
        // 田字格作为开关：点一下进入（记下进入前的排版），再点一下取消回到原排版
        if (this.layout === 'g') {
          this.layout = this.layoutBeforeGrid || 'h'
        } else {
          this.layoutBeforeGrid = this.layout
          this.layout = 'g'
        }
      } else {
        this.layout = l
      }
    },
    togglePinyin() {
      this.showPinyin = !this.showPinyin
    },
    toggleSec(k) {
      this.open[k] = !this.open[k]
    },
    loadState() {
      try {
        const f = uni.getStorageSync(FAV_KEY) || {}
        this.faved = !!f[this.key]
      } catch (e) { /* ignore */ }
      const st = reciteState(this.key)
      this.reciteStatus = st.state
      this.reciteStage = st.r ? st.r.stage : 0
      this.recited = st.state !== 'new'
    },
    toggleFav() {
      try {
        const f = uni.getStorageSync(FAV_KEY) || {}
        if (f[this.key]) { delete f[this.key]; this.faved = false }
        else { f[this.key] = { t: this.poem.t, a: this.poem.a }; this.faved = true }
        uni.setStorageSync(FAV_KEY, f)
        uni.showToast({ title: this.faved ? '已收藏' : '已取消收藏', icon: 'none' })
      } catch (e) { /* ignore */ }
    },
    toggleRecite() {
      const st = reciteState(this.key)
      if (st.state === 'new') {
        const r = markRecited(this.key, this.poem)
        this.loadState()
        uni.showToast({ title: r.toast, icon: 'none' })
      } else if (st.state === 'due') {
        if (!this.isRecitePassed) {
          uni.showToast({ title: '先朗读、背诵或默写过关，再完成复习', icon: 'none' })
          return
        }
        const r = markReviewed(this.key)
        this.reviewPass = null
        this.loadState()
        uni.showToast({ title: r.toast, icon: 'none' })
      } else if (st.state === 'wait') {
        this.confirmOpen = true
      } else {
        uni.showToast({ title: '这首已经掌握了', icon: 'none' })
      }
    },
    confirmRemoveRecite() {
      this.confirmOpen = false
      removeRecite(this.key)
      this.reviewPass = null
      this.loadState()
      uni.showToast({ title: '已取消背会', icon: 'none' })
    },
    speechText() {
      return `${this.poem.t}。${this.poem.a}。${this.poem.lines.join('')}`
    },
    toggleRead() {
      if (this.speaking) {
        stopRead()
        this.speaking = false
      } else {
        startRead(this.speechText(), (v) => { this.speaking = v }, () => this.markReviewPass('朗读'))
      }
    },
    setSpeed(key) {
      setReadSpeed(key, this.speechText(), () => this.markReviewPass('朗读'))
    },
    prev() {
      this.cur = (this.cur - 1 + this.pool.length) % this.pool.length
      this.go()
    },
    next() {
      this.cur = (this.cur + 1) % this.pool.length
      this.go()
    },
    go() {
      stopRead()
      this.speaking = false
      this.loadPoem()
      this.loadState()
      uni.setNavigationBarTitle({ title: this.poem.t || '读诗' })
      // 切诗后瞬间回顶，避免停留在上一首的滚动位置
      this.$nextTick(() => {
        uni.pageScrollTo({ scrollTop: 0, duration: 0 })
      })
    },
    openShare() {
      uni.navigateTo({ url: `/pages/share/share?key=${encodeURIComponent(this.key)}` })
    },
  },
  onShareAppMessage() {
    return {
      title: `诗词曲 · ${this.poem.t}`,
      path: `/pages/read/read?key=${encodeURIComponent(this.key)}`,
    }
  },
}
</script>

<style>
.rd-page {
  min-height: 100vh;
  background-color: #f6f2e9;
  padding: 20rpx 28rpx 0;
  box-sizing: border-box;
}
.toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 24rpx;
}
/* 工具栏样式统一加 .toolbar 前缀，避免被其他页面全局同名 .rd-seg/.rd-seg-item 覆盖（uni-app H5 样式全局注入） */
.toolbar > .rd-seg,
.toolbar > .pinyin-toggle {
  flex-shrink: 0;
}
.rd-seg {
  display: flex;
  flex-direction: row;
  background-color: #efe9dc;
  border-radius: 36rpx;
  padding: 5rpx;
}
.toolbar .rd-seg {
  flex-shrink: 0;
}
.toolbar .rd-seg-item {
  padding: 10rpx 22rpx;
  border-radius: 32rpx;
  flex-shrink: 0;
  white-space: nowrap;
}
.toolbar .rd-seg-item text { font-size: 26rpx; color: #7a7268; white-space: nowrap; }
.toolbar .rd-seg-item.on { background-color: #3a3531; }
.toolbar .rd-seg-item.on text { color: #fff; font-weight: bold; }
.toolbar .pinyin-toggle {
  padding: 12rpx 26rpx;
  border-radius: 32rpx;
  border: 1rpx solid #e2d9c8;
  background-color: #fffdf7;
  flex-shrink: 0;
  white-space: nowrap;
}
.toolbar .pinyin-toggle text { font-size: 26rpx; color: #7a7268; }
.toolbar .pinyin-toggle.on { background-color: #f6e2de; border-color: #e8b6ae; }
.toolbar .pinyin-toggle.on text { color: #b5352a; font-weight: bold; }
.recite-subs { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 12rpx; margin-bottom: 20rpx; }
.recite-sub { padding: 10rpx 26rpx; border-radius: 32rpx; border: 1rpx solid #e2d9c8; background-color: #fffdf7; }
.recite-sub text { font-size: 24rpx; color: #7a7268; }
.recite-sub.on { background-color: #f6e2de; border-color: #e8b6ae; }
.recite-sub.on text { color: #b5352a; font-weight: bold; }
.dictate-bar { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; gap: 12rpx; margin-bottom: 20rpx; }
.dictate-seg .rd-seg-item { padding: 10rpx 24rpx; border-radius: 32rpx; flex-shrink: 0; white-space: nowrap; }
.dictate-seg .rd-seg-item text { font-size: 24rpx; color: #7a7268; white-space: nowrap; }
.reshuffle { padding: 10rpx 26rpx; border-radius: 32rpx; border: 1rpx solid #e2d9c8; background-color: #fffdf7; }
.reshuffle text { font-size: 24rpx; color: #7a7268; }
.dictate-stat { font-size: 24rpx; color: #9a9184; }

/* 默写作答弹窗：最顶层遮罩 + 贴底面板 */
.dict-mask {
  position: fixed;
  left: 0; right: 0; top: 0; bottom: 0;
  z-index: 900;
  background-color: rgba(0, 0, 0, 0.42);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.dictate-pad {
  width: 100%;
  box-sizing: border-box;
  background-color: #fffdf7;
  border-top: 1rpx solid #e8ddc9;
  border-radius: 28rpx 28rpx 0 0;
  padding: 32rpx 24rpx 48rpx;
  box-shadow: 0 -6rpx 24rpx rgba(0, 0, 0, 0.08);
}
.dictate-hint { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end; font-size: 30rpx; color: #2b2622; text-align: center; line-height: 1.8; }
.hint-col { display: flex; flex-direction: column; align-items: center; }
/* 拼音激活时：每列上拼音下汉字，拼音含空格字的读音完整显示（提示用，不作答） */
.dictate-hint.has-py .hint-col { padding: 0 10rpx; }
.hint-py { display: block; height: 30rpx; line-height: 30rpx; font-size: 20rpx; color: var(--scq-ctrl-sub, #8b8275); white-space: nowrap; }
.hint-char { display: inline-block; min-width: 1em; text-align: center; }
.hint-char.hint-blank, .hint-char.hint-cur-blank, .hint-char.hint-cur-filled { border-bottom: 2rpx dashed #c0483b; }
.hint-char.hint-cur-filled { color: #b5352a; }
.hint-char.hint-filled { color: #2b2622; }
.dictate-opts { display: flex; flex-direction: row; justify-content: center; flex-wrap: wrap; gap: 20rpx; margin-top: 24rpx; }
.dictate-opt {
  width: 118rpx;
  height: 110rpx;
  border: 1rpx solid #d9cdb8;
  border-radius: 14rpx;
  background-color: #fffdf7;
  display: flex;
  align-items: center;
  justify-content: center;
}
.dictate-opt text { font-size: 52rpx; color: #2b2622; font-weight: bold; }
.dictate-tip { font-size: 24rpx; color: #9a9184; text-align: center; margin-top: 22rpx; }
/* 批改结果卡片（原页面诗卡下方） */
.grade-card {
  margin-top: 20rpx;
  background-color: #fffdf7;
  border: 1rpx solid #e8ddc9;
  border-radius: 18rpx;
  padding: 22rpx 24rpx;
}
/* 批改结果条 */
.dictate-result { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 6rpx 4rpx; }
.score-wrap { display: flex; flex-direction: row; align-items: baseline; }
.score-num { font-size: 72rpx; color: #b5352a; font-weight: bold; line-height: 1; }
.score-unit { font-size: 26rpx; color: #b5352a; margin-left: 4rpx; }
.score-detail { font-size: 26rpx; color: #9a9184; margin-left: 16rpx; }
.score-comment { font-size: 28rpx; color: #6b6259; }
.dictate-again { margin-top: 24rpx; padding: 16rpx 0; border: 1rpx solid #d9cdb8; border-radius: 36rpx; text-align: center; }
.dictate-again text { font-size: 28rpx; color: #6b6259; }

.rd-poem-card {
  position: relative;
  background-color: #fffdf7;
  border: 1rpx solid #e8ddc9;
  border-radius: 20rpx;
  padding: 40rpx 28rpx 56rpx;
  box-shadow: 0 8rpx 30rpx rgba(120, 90, 50, 0.06);
  min-height: 380rpx;
  overflow-x: auto;
  overflow-y: hidden;
}
.title-wrap { display: flex; flex-direction: column; align-items: center; }
.title-py { font-size: 24rpx; color: #8b8275; letter-spacing: 2rpx; }
.rd-poem-title { font-size: 46rpx; font-weight: bold; color: #2b2622; letter-spacing: 4rpx; margin-top: 6rpx; }
.rd-poem-author { font-size: 26rpx; color: #9a9184; margin-top: 10rpx; }
.lines { margin-top: 36rpx; width: 100%; }
/* 语义行容器：横排按宽度自动折行（只在分句边界折），分句内部不换行 */
.line-group {
  display: flex;
  flex-direction: row;
  justify-content: center;
  flex-wrap: wrap;
  width: 100%;
  margin-bottom: 20rpx;
}
.line-group.nowrap { flex-wrap: nowrap; }
.clause {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  flex: none;
}
/* 田字格：自动折行时每个分句独占一行格子；按数据一行时一个语义行一排格子 */
.rd-poem-card.layout-g .line-group {
  flex-direction: column;
  align-items: center;
}
.rd-poem-card.layout-g .line-group.nowrap {
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
}
.char {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  flex: none;
  box-sizing: border-box;
  min-width: 0;
  padding: 0;
}
/* 田字格（对齐原项目样式）：拼音四线三格 + 汉字米字虚线格，每字固定方形格，相邻格共用边线 */
.grid-line {
  justify-content: center;
  margin-bottom: 16rpx;
  width: 100%;
}
.char.grid {
  flex: none;
  width: 76rpx;
  margin: 0 0 0 -1rpx;
  padding: 0;
  border: none;
  border-radius: 0;
  background-image: none;
  justify-content: flex-start;
  box-sizing: border-box;
}
.char.grid:first-child { margin-left: 0; }
/* 拼音：四线三格（顶/底线实线，中间两条浅线） */
.char.grid .py {
  display: block;
  width: 100%;
  height: 34rpx;
  line-height: 34rpx;
  font-size: 17rpx;
  text-align: center;
  color: #8b8275;
  border-left: 1rpx solid #d79a90;
  border-right: 1rpx solid #d79a90;
  box-sizing: border-box;
  background-image:
    linear-gradient(#d79a90, #d79a90),
    linear-gradient(rgba(215, 154, 144, 0.55), rgba(215, 154, 144, 0.55)),
    linear-gradient(rgba(215, 154, 144, 0.55), rgba(215, 154, 144, 0.55)),
    linear-gradient(#d79a90, #d79a90);
  background-size: 100% 1rpx, 100% 1rpx, 100% 1rpx, 100% 1rpx;
  background-position: 0 0, 0 33.3%, 0 66.6%, 0 100%;
  background-repeat: no-repeat;
}
/* 标点格：同样画出四线三格（空着不写拼音），让整行拼音格横线贯通、对齐完整 */
/* 汉字：米字格（方框 + 虚线十字） */
.char.grid .hz {
  display: block;
  width: 100%;
  height: 76rpx;
  line-height: 76rpx;
  font-size: 54rpx;
  text-align: center;
  color: #2b2622;
  border: 1rpx solid #d79a90;
  box-sizing: border-box;
  background-image:
    repeating-linear-gradient(180deg, rgba(215, 154, 144, 0.7) 0 4px, transparent 4px 8px),
    repeating-linear-gradient(90deg, rgba(215, 154, 144, 0.7) 0 4px, transparent 4px 8px);
  background-size: 1px 100%, 100% 1px;
  background-position: 50% 0, 0 50%;
  background-repeat: no-repeat;
}
.char.grid.punct .hz {
  text-align: left;
  padding-left: 6rpx;
}
.char.grid.cur .hz { color: transparent; background-color: #e8c9c2; }
.char.grid.blank .hz { color: transparent; }
.char.grid.dict-fill .hz { color: #b5352a; }
.char.grid.cur.dict-fill .hz { color: #b5352a; background-color: #f6e2de; }
.char.grid.right .hz { color: #3f6e2c; }
.char.grid.wrong .hz { color: #b5352a; text-decoration: line-through; }
.py { font-size: 18rpx; color: #8b8275; line-height: 1.2; white-space: nowrap; }
.hz { font-size: 40rpx; color: #2b2622; line-height: 1.3; }
.font-24 .hz { font-size: 24rpx; }
.font-28 .hz { font-size: 28rpx; }
.font-32 .hz { font-size: 32rpx; }
.font-36 .hz { font-size: 36rpx; }
.font-40 .hz { font-size: 40rpx; }
.char.blank .hz { color: #b5352a; }
/* 横排默写空格：红色虚线横线占位（对齐原项目样式） */
.rd-poem-card.layout-h .char.blank .hz { color: transparent; border-bottom: 2rpx dashed #c0483b; }
/* 当前作答空：粉色实心块高亮（对齐原项目） */
.rd-poem-card.layout-h .char.cur .hz {
  color: transparent;
  border-bottom: none;
  background-color: #e8c9c2;
  border-radius: 4rpx;
}
/* 作答阶段已填空：红字 + 红色虚线（标记默写填入，可点字重选修改） */
.rd-poem-card.layout-h .char.dict-fill .hz { color: #b5352a; border-bottom: 2rpx dashed #c0483b; }
/* 正在重选修改的已填空：浅粉底保留原填字可见 */
.rd-poem-card.layout-h .char.cur.dict-fill .hz {
  color: #b5352a;
  background-color: #f6e2de;
  border-bottom: 2rpx dashed #c0483b;
  border-radius: 4rpx;
}
/* 批改：填对=绿字绿框；填错=红字删除线+红底框 */
.char.right .hz { color: #3f6e2c; }
.rd-poem-card.layout-h .char.right .hz { color: #3f6e2c; border-bottom: 2rpx solid #5f8a4a; }
.char.wrong .hz { color: #b5352a; text-decoration: line-through; }
.rd-poem-card.layout-h .char.wrong .hz { color: #b5352a; border-bottom: 2rpx solid #b5352a; }
/* 填错时上方浮现的正确答案小字 */
.correct-hint { position: absolute; top: -26rpx; left: 0; right: 0; text-align: center; font-size: 20rpx; color: #3f6e2c; line-height: 1; white-space: nowrap; }
.char.hide .hz { color: #c9bca4; }

/* 竖排：DOM 首个元素排最右（题目），之后每句一列依次向左；整体水平居中 */
.vwrap {
  display: flex;
  flex-direction: row-reverse;
  justify-content: center;
  align-items: flex-start;
  min-width: max-content;
  padding: 6rpx 0 4rpx;
}
.vside { display: flex; flex-direction: row; align-items: flex-start; margin-left: 18rpx; }
.vwrap.ltr { flex-direction: row; }
.vwrap.ltr .vside, .vwrap.ltr .vcol { flex-direction: row-reverse; margin-left: 0; margin-right: 18rpx; }
.vwrap.ltr .vcol { margin-right: 14rpx; }
.vwrap.ltr .vauthor { writing-mode: vertical-lr; }
.vcol { display: flex; flex-direction: row; align-items: flex-start; margin-left: 14rpx; }
.vchars { display: flex; flex-direction: column; align-items: center; }
.vchar { position: relative; width: 54rpx; height: 54rpx; display: flex; align-items: center; justify-content: center; }
.vhz { font-size: 36rpx; color: #2b2622; line-height: 1; }
.vpys { display: flex; flex-direction: column; align-items: center; margin-left: 4rpx; }
.vpy { height: 54rpx; line-height: 54rpx; font-size: 18rpx; color: #8b8275; text-align: center; white-space: nowrap; }
/* 竖排默写空格：与横排一致，空白占位 + 红色虚线底边（不用红色方框） */
.vchar.blank .vhz { color: transparent; border-bottom: 2rpx dashed #c0483b; }
.vchar.cur .vhz { color: transparent; background-color: #e8c9c2; border-radius: 4rpx; border-bottom: none; }
.vchar.dict-fill .vhz { color: #b5352a; }
.vchar.cur.dict-fill .vhz { color: #b5352a; background-color: #f6e2de; }
.vchar.right .vhz { color: #3f6e2c; }
.vchar.wrong .vhz { color: #b5352a; text-decoration: line-through; }
/* 批改：竖排的正确答案小字放在错字侧边（从右到左→右侧，从左到右→左侧），不再压在上一字上 */
.vcorrect-hint { position: absolute; top: 50%; left: 100%; transform: translateY(-50%); font-size: 20rpx; color: #3f6e2c; line-height: 1; white-space: nowrap; }
.vwrap.ltr .vcorrect-hint { left: auto; right: 100%; }
.vchar.hide .vhz { color: #c9bca4; }
.vtitle-hz { font-size: 34rpx; font-weight: bold; color: #2b2622; line-height: 1; }
.vauthor { font-size: 22rpx; color: #9a9184; writing-mode: vertical-rl; margin-top: 16rpx; }
.rd-seal {
  position: absolute;
  right: 24rpx;
  bottom: 20rpx;
  width: 56rpx;
  height: 56rpx;
  background-color: #b5352a;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rd-seal text { color: #fbf3ec; font-size: 32rpx; font-weight: bold; }

.ops { display: flex; flex-direction: row; margin-top: 28rpx; }
.op { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20rpx 0 18rpx; box-sizing: border-box; }
.op-ico { font-size: 40rpx; color: var(--scq-sub, #8b8275); line-height: 1; }
.op-label { font-size: 24rpx; color: var(--scq-ctrl-sub, #6b6259); margin-top: 10rpx; }
.op-ico.speaking, .op-label.speaking { color: #b5352a; }
.op-ico.faved, .op-label.faved { color: var(--scq-ctrl-accent, #b5352a); }
.op-ico.due, .op-label.due { color: var(--scq-ctrl-accent, #b5352a); font-weight: bold; }
/* 已背会 / 已复习 / 已掌握：浅色圆角框 + 红底白勾方块 + 红色文字 */
.op-recited {
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border: 1rpx solid var(--scq-ctrl-line, #e8ddc9);
  border-radius: 14rpx;
}
.op-recited .op-ico {
  width: 44rpx;
  height: 44rpx;
  line-height: 44rpx;
  text-align: center;
  border-radius: 10rpx;
  background-color: var(--scq-ctrl-accent, #b5352a);
  color: #fff;
  font-size: 28rpx;
  font-weight: bold;
}
.op-recited .op-label {
  color: var(--scq-ctrl-accent, #b5352a);
  font-weight: bold;
}

.speed-bar { display: flex; flex-direction: row; align-items: center; margin: 12rpx 0 0; padding: 12rpx 16rpx; border: 1rpx solid var(--scq-line, #e8ddc9); border-radius: 48rpx; background: var(--scq-bg, #fffdf7); }
.speed-label { font-size: 26rpx; color: var(--scq-sub, #8b8275); padding: 0 22rpx 0 8rpx; flex-shrink: 0; }
.speed-seg { flex: 1; display: flex; flex-direction: row; background: var(--scq-ctrl-track, #efe9dc); border-radius: 40rpx; padding: 4rpx; }
.speed-opt { flex: 1; text-align: center; padding: 12rpx 0; border-radius: 36rpx; }
.speed-opt text { font-size: 26rpx; color: var(--scq-ctrl-sub, #6b6259); }
.speed-opt.active { background: var(--scq-ink, #2b2622); }
.speed-opt.active text { color: var(--scq-bg, #fffdf7); font-weight: bold; }

.sections { margin-top: 32rpx; }
.sec { border-bottom: 1rpx solid #e8ddc9; }
.sec-head { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 26rpx 4rpx; }
.sec-title { font-size: 30rpx; color: #2b2622; font-weight: bold; }
.sec-arrow { font-size: 34rpx; color: #9a9184; }
.sec-body { padding: 0 4rpx 26rpx; }
.sec-text { font-size: 27rpx; color: #6b6259; line-height: 1.7; white-space: pre-line; }
.sec-extra { display: block; margin-top: 12rpx; }
.ci-row { display: flex; flex-direction: row; margin-bottom: 10rpx; }
.ci-word { font-size: 27rpx; color: var(--scq-ctrl-accent, #b5352a); font-weight: bold; }
.ci-colon { font-size: 27rpx; color: var(--scq-ink, #2b2622); margin-right: 4rpx; }
.ci-desc { font-size: 27rpx; color: #6b6259; line-height: 1.6; }
.sub-block { margin-top: 18rpx; padding-top: 16rpx; border-top: 1rpx dashed #e8ddc9; }
.sub-title { display: block; font-size: 26rpx; color: #7a4a3a; font-weight: bold; margin-bottom: 10rpx; }

.pager { display: flex; flex-direction: row; gap: 20rpx; margin-top: 36rpx; }
.pager-btn {
  flex: 1;
  height: 84rpx;
  border: 1rpx solid #d9cdb8;
  border-radius: 42rpx;
  background-color: #fffdf7;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pager-btn text { font-size: 28rpx; color: #6b6259; }
.rd-bottom-space { height: 60rpx; }

/* 纸面主题：由设置页下发的 CSS 变量统一控制（夜读为深色），保留原色作兜底 */
.rd-paper-photo { position: absolute; left: 0; right: 0; top: 0; bottom: 0; background-size: cover; background-position: center; opacity: .16; z-index: 0; }
.rd-poem-card > text, .rd-poem-card > view:not(.rd-paper-photo) { position: relative; z-index: 1; }
/* 印章必须是 absolute 定位右下角：选择器需带 view 类型，与上一行优先级相同并靠后覆盖，否则会被改成 relative 掉到左下 */
.rd-poem-card > view.rd-seal { position: absolute; right: 24rpx; bottom: 20rpx; z-index: 2; }
.rd-poem-card { background-color: var(--scq-bg, #fffdf7); border-color: var(--scq-line, #e8ddc9); }
.rd-poem-title, .hz, .vhz, .vtitle-hz { color: var(--scq-ink, #2b2622); }
.rd-poem-author, .title-py, .py, .vpy, .dictate-stat { color: var(--scq-sub, #8b8275); }
.toolbar .rd-seg, .dictate-seg, .toolbar .pinyin-toggle, .recite-sub, .reshuffle, .pager-btn, .dictate-pad, .grade-card {
  background-color: var(--scq-ctrl-bg, #fffdf7);
  border-color: var(--scq-ctrl-line, #e8ddc9);
}
.toolbar .rd-seg, .dictate-seg { background-color: var(--scq-ctrl-track, #efe9dc); }
.toolbar .rd-seg-item text, .dictate-seg .rd-seg-item text { color: var(--scq-ctrl-sub, #8b8275); }
.toolbar .rd-seg-item.on, .dictate-seg .rd-seg-item.on { background-color: var(--scq-ctrl-active, #3a3531); }
.toolbar .rd-seg-item.on text, .dictate-seg .rd-seg-item.on text { color: #fff; font-weight: bold; }
.toolbar .pinyin-toggle text, .recite-sub text, .reshuffle text, .pager-btn text, .dictate-tip, .sec-text, .ci-desc { color: var(--scq-ink, #2b2622); }
/* 默写面板：提示行、已填字、当前高亮格与选项方块跟随界面主题，避免夜读深底上的深字看不清 */
.dictate-hint, .hint-char.hint-filled { color: var(--scq-ctrl-ink, #2b2622); }
.hint-char.hint-blank, .hint-char.hint-cur-blank, .hint-char.hint-cur-filled { border-bottom-color: var(--scq-ctrl-accent, #c0483b); }
.hint-char.hint-cur-filled { color: var(--scq-ctrl-accent, #b5352a); }
.dictate-opt { background-color: var(--scq-ctrl-sel-bg, #fffdf7); border-color: var(--scq-ctrl-line, #d9cdb8); }
.dictate-opt text { color: var(--scq-ctrl-ink, #2b2622); }
.toolbar .pinyin-toggle.on, .recite-sub.on { background-color: #f6e2de; }
.toolbar .pinyin-toggle.on text, .recite-sub.on text { color: #b5352a; }
.sec { border-color: var(--scq-line, #e8ddc9); }
.sec-title, .sub-title { color: var(--scq-ink, #2b2622); }
.ci-word { color: var(--scq-ctrl-accent, #b5352a); }
.ci-colon { color: var(--scq-ink, #2b2622); }
/* 字号 / 拼音 / 行距档位：由行内样式下发，这里让汉字继承行字号 */
.lines .hz { font-size: inherit; }
/* 平仄标注：汉字下方小字，入声按仄处理 */
.pz { position: absolute; bottom: -20rpx; left: 0; right: 0; text-align: center; font-size: 17rpx; line-height: 1; color: #8b8275; pointer-events: none; }
.pz-p { color: #3f6e2c; }
.pz-z { color: #b5352a; }
.pz-r { color: #8a5a1f; }
.vpz { position: absolute; right: -12rpx; bottom: 0; font-size: 15rpx; line-height: 1; color: #8b8275; }
.vpz.pz-p { color: #3f6e2c; }
.vpz.pz-z { color: #b5352a; }
.vpz.pz-r { color: #8a5a1f; }
.pz-legend { text-align: right; margin-top: 10rpx; }
.pz-legend text { font-size: 21rpx; color: #9a9184; }
</style>
