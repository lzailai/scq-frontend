// 诗词导图：mermaid mindmap 解析、数据标准化、放射簇布局与配色。
// 纯计算模块，不依赖 uni-app / DOM，页面（H5 与小程序）与离线脚本可复用。
//
// 数据格式（notes.json 的 map 字段）：
//   { root: '静夜思', branches: [ { name: '全诗', items: ['床前明月光', ...] } ] }
// 也兼容直接给 mermaid 文本（map 为字符串，或 map.mermaid 为字符串）：
//   mindmap
//     root((静夜思))
//       全诗
//         床前明月光
//         ...

export const MIND_COLORS = [
  { bg: '#F1EC5C' }, // 黄
  { bg: '#B0E674' }, // 绿
  { bg: '#B59BE9' }, // 紫
  { bg: '#EB90E9' }, // 粉紫
  { bg: '#F48DCB' }, // 玫红
]
export const MIND_ROOT_BG = '#0B0BE0'
export const MIND_ROOT_FG = '#FFFFFF'
export const MIND_NODE_FG = '#1F1D1B'

// ---------- mermaid mindmap 解析 ----------

// 去掉节点形状语法，只留文字：((圆)) / (圆) / {{六边形}} / [方] / ))云(( / )云(
function cleanLabel(raw) {
  let s = String(raw || '').trim()
  s = s.replace(/::icon\([^)]*\)/g, '').replace(/:::.*$/, '').trim()
  if (!s) return ''
  const patterns = [
    /^(?:[\w-]+\s*)?\(\((.+)\)\)$/,
    /^(?:[\w-]+\s*)?\{\{(.+)\}\}$/,
    /^(?:[\w-]+\s*)?\((.+)\)$/,
    /^(?:[\w-]+\s*)?\[(.+)\]$/,
    /^(?:[\w-]+\s*)?\)\)(.+)\(\($/,
    /^(?:[\w-]+\s*)?\)(.+)\($/,
  ]
  for (const re of patterns) {
    const m = s.match(re)
    if (m) return m[1].trim()
  }
  return s
}

export function parseMermaid(source) {
  const text = String(source || '').replace(/\r/g, '')
  const rows = []
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || /^mindmap$/i.test(t) || t.startsWith('%%') || t.startsWith('```')) continue
    const indent = (line.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '  ').length
    const label = cleanLabel(t)
    if (label) rows.push({ indent, label })
  }
  if (!rows.length) return null

  // 按缩进栈建树
  const top = { label: '', indent: -1, children: [] }
  const stack = [top]
  for (const r of rows) {
    while (stack.length > 1 && r.indent <= stack[stack.length - 1].indent) stack.pop()
    const node = { label: r.label, indent: r.indent, children: [] }
    stack[stack.length - 1].children.push(node)
    stack.push(node)
  }
  const roots = top.children
  if (!roots.length) return null
  const root = roots[0]
  // 同缩进出现多个顶层节点时，其余并入根的分支
  if (roots.length > 1) roots.slice(1).forEach((n) => root.children.push(n))

  const branches = root.children.map((b) => {
    const items = []
    const walk = (n) => {
      if (!n.children.length) {
        items.push(n.label)
        return
      }
      n.children.forEach(walk)
    }
    b.children.forEach(walk)
    return { name: b.label, items }
  })
  return { root: root.label, branches }
}

// ---------- 数据标准化 ----------

function normalizeBranch(b) {
  if (b == null) return { name: '', items: [] }
  if (typeof b === 'string') return { name: b, items: [] }
  const name = String(b.name != null ? b.name : b.label != null ? b.label : '')
  const items = []
  if (Array.isArray(b.items)) {
    b.items.forEach((x) => {
      if (x == null) return
      if (typeof x === 'string' || typeof x === 'number') items.push(String(x))
      else items.push(String(x.name != null ? x.name : x.label != null ? x.label : ''))
    })
  }
  if (Array.isArray(b.children)) {
    b.children.forEach((c) => {
      if (c == null) return
      if (typeof c === 'string') items.push(c)
      else items.push(String(c.name != null ? c.name : c.label != null ? c.label : ''))
    })
  }
  return { name, items: items.filter((s) => s !== '') }
}

export function normalizeMindData(map) {
  if (!map) return null
  if (typeof map === 'string') return parseMermaid(map)
  if (typeof map.mermaid === 'string') return parseMermaid(map.mermaid)
  const rawRoot = map.root != null ? map.root : map.name
  if (rawRoot == null) return null
  const root = String(rawRoot)
  const rawBranches = Array.isArray(map.branches)
    ? map.branches
    : Array.isArray(map.children)
      ? map.children
      : []
  const branches = rawBranches.map(normalizeBranch).filter((b) => b.name || b.items.length)
  return { root, branches }
}

// ---------- 尺寸估算 ----------

const CJK_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/
function charEm(ch) {
  if (CJK_RE.test(ch)) return 1
  if (ch === ' ') return 0.33
  return 0.56
}
// 估算文本在 maxW 宽度下折行后的行数与最大行宽；显式 \n 也计入（根节点用空格分行）
function measureText(text, fs, maxW) {
  const parts = String(text).split('\n')
  let totalLines = 0
  let maxLine = 0
  for (const part of parts) {
    const chars = Array.from(part)
    if (!chars.length) {
      totalLines += 1
      continue
    }
    let lineW = 0
    let n = 1
    for (const ch of chars) {
      const cw = charEm(ch) * fs
      if (lineW > 0 && lineW + cw > maxW) {
        maxLine = Math.max(maxLine, lineW)
        n += 1
        lineW = cw
      } else {
        lineW += cw
      }
    }
    maxLine = Math.max(maxLine, lineW)
    totalLines += n
  }
  return { lines: Math.max(1, totalLines), width: maxLine }
}

function makeNode(text, kind, fs, opts) {
  let t = String(text == null ? '' : text).trim()
  // 根节点：遇到空格把标题与作者分成两行（如「次北固山下 唐·王湾」）
  if (kind === 'root') t = t.replace(/[\s\u3000]+/g, '\n')
  const cfg =
    kind === 'root'
      ? { padX: 7, padY: 6, maxTextW: opts.maxTextW || Math.max(48, fs * 5.2) }
      : kind === 'branch'
        ? { padX: 9, padY: 5, maxTextW: opts.maxTextW || 100 }
        : { padX: 7, padY: 4, maxTextW: opts.maxTextW || 96 }
  const lineH = Math.round(fs * 1.36 * 10) / 10
  const measured = measureText(t, fs, cfg.maxTextW)
  let w = measured.width + cfg.padX * 2
  let h = measured.lines * lineH + cfg.padY * 2 + 2
  if (kind === 'root') {
    const d = Math.max(46, w, h)
    w = d
    h = d
  }
  return { text: t, kind, w: Math.ceil(w), h: Math.ceil(h), fs, lineH }
}

// ---------- 布局：中心主题 + 彩色分支簇向四周放射 ----------

const toRad = (deg) => (deg * Math.PI) / 180
const round1 = (v) => Math.round(v * 10) / 10

/**
 * @param {object|string} map 笔记里的 map 字段（对象 / mermaid 文本 / {mermaid}）
 * @param {{width?:number,padding?:number}} opts width 为导图容器可用宽度（px）
 * @returns {{width:number,height:number,nodes:Array,edges:Array}|null}
 */
export function layoutMindmap(map, opts = {}) {
  const data = normalizeMindData(map)
  if (!data) return null

  const boxW = Math.max(240, Math.round(opts.width || 343))
  const pad = opts.padding == null ? 6 : opts.padding
  // 字号随容器宽度微调：343px 手机约 11px，平板/桌面封顶 13.5px
  const fsLeaf = Math.round(Math.min(13.5, Math.max(10, boxW / 30.5)) * 2) / 2
  const fsBranch = Math.min(14.5, fsLeaf + 0.5)
  const fsRoot = Math.min(16, fsLeaf + 3)
  const maxTextW = Math.max(56, Math.round(fsLeaf * 8.4))

  const root = makeNode(data.root || '导图', 'root', fsRoot, {})
  const branches = []
  data.branches.forEach((b, i) => {
    const color = MIND_COLORS[i % MIND_COLORS.length]
    const bn = makeNode(b.name, 'branch', fsBranch, { maxTextW })
    const leaves = (b.items || []).map((it) => makeNode(it, 'leaf', fsLeaf, { maxTextW }))
    bn.color = color
    leaves.forEach((l) => {
      l.color = color
    })
    if (bn.text || leaves.length) branches.push({ node: bn, leaves, color })
  })

  const settled = []
  root.x = 0
  root.y = 0
  settled.push(root)

  const hits = (n, cx, cy, margin) => {
    for (let i = 0; i < settled.length; i++) {
      const o = settled[i]
      if (
        Math.abs(cx - o.x) < (n.w + o.w) / 2 + margin &&
        Math.abs(cy - o.y) < (n.h + o.h) / 2 + margin
      ) {
        return true
      }
    }
    return false
  }

  const nB = branches.length
  if (nB) {
    // 1) 角度分配：按分支规模（叶子数、字数）分扇区，首个分支中心对齐正右方
    const weights = branches.map((b) => {
      let chars = 0
      b.leaves.forEach((l) => {
        chars += Array.from(l.text).length
      })
      return 1.2 + b.leaves.length * 0.95 + chars * 0.06
    })
    const totalWeight = weights.reduce((a, b) => a + b, 0)
    const gapDeg = nB > 1 ? Math.min(10, 42 / nB) : 0
    const availDeg = 360 - gapDeg * nB
    const centers = []
    let cursor = 0
    for (let i = 0; i < nB; i++) {
      const span = (availDeg * weights[i]) / totalWeight
      centers.push(cursor + span / 2)
      cursor += span + gapDeg
    }
    const shift = -centers[0]
    branches.forEach((b, i) => {
      const deg = centers[i] + shift
      const rad = toRad(deg)
      b.deg = deg
      b.ux = Math.cos(rad)
      b.uy = Math.sin(rad)
    })

    // 2) 分支节点定位：中心向外的椭圆半径上，若与已放节点重叠则沿径向向外推
    const maxBranchW = Math.max(...branches.map((b) => b.node.w))
    const r1 = Math.max(root.w / 2 + maxBranchW / 2 + 16, boxW * 0.16)
    branches.forEach((b) => {
      let mult = 1
      let cx = b.ux * r1 * mult
      let cy = b.uy * r1 * 1.06 * mult
      let guard = 0
      while (hits(b.node, cx, cy, 8) && guard < 80) {
        mult += 0.1
        cx = b.ux * r1 * mult
        cy = b.uy * r1 * 1.06 * mult
        guard += 1
      }
      b.node.x = cx
      b.node.y = cy
      settled.push(b.node)
    })

    // 3) 叶簇：分支偏上下时叶子横向排（超宽折行），偏左右时叶子竖向排（超高折列）
    //    整簇若与已放节点碰撞，整簇沿径向向外推，保持簇内整齐。
    const halfProj = (node, vx, vy) => (Math.abs(vx) * node.w + Math.abs(vy) * node.h) / 2
    branches.forEach((b) => {
      const leaves = b.leaves
      if (!leaves.length) return
      const ux = b.ux
      const uy = b.uy
      const horizontalRows = Math.abs(uy) >= Math.abs(ux) * 0.82
      const vx = horizontalRows ? 1 : 0
      const vy = horizontalRows ? 0 : 1
      const gapT = 5
      const gapR = 13
      const spanLimit = horizontalRows ? Math.max(120, boxW - pad * 2 - 6) : 176
      const halfV = (o) => halfProj(o, vx, vy)
      const halfU = (o) => halfProj(o, ux, uy)

      const rows = []
      let cur = []
      let curSpan = 0
      leaves.forEach((lf) => {
        const sp = halfV(lf) * 2
        const add = (cur.length ? gapT : 0) + sp
        if (cur.length && curSpan + add > spanLimit) {
          rows.push(cur)
          cur = []
          curSpan = 0
        }
        curSpan += (cur.length ? gapT : 0) + sp
        cur.push(lf)
      })
      if (cur.length) rows.push(cur)

      const offsets = new Map()
      let dist = halfU(b.node) + gapR
      rows.forEach((row) => {
        const rowHalfU = Math.max(...row.map(halfU))
        const centerDist = dist + rowHalfU
        const totalV =
          row.reduce((s, l) => s + halfV(l) * 2, 0) + gapT * (row.length - 1)
        let tCur = -totalV / 2
        row.forEach((lf) => {
          const sp = halfV(lf) * 2
          const t = tCur + sp / 2
          tCur += sp + gapT
          offsets.set(lf, {
            dx: ux * centerDist + vx * t,
            dy: uy * centerDist + vy * t,
          })
        })
        dist = centerDist + rowHalfU + gapR
      })

      const tryPlace = (extra) => {
        const pts = leaves.map((lf) => {
          const o = offsets.get(lf)
          return {
            lf,
            x: b.node.x + o.dx + ux * extra,
            y: b.node.y + o.dy + uy * extra,
          }
        })
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const A = pts[i]
            const B = pts[j]
            if (
              Math.abs(A.x - B.x) < (A.lf.w + B.lf.w) / 2 + 3 &&
              Math.abs(A.y - B.y) < (A.lf.h + B.lf.h) / 2 + 3
            ) {
              return null
            }
          }
          if (hits(pts[i].lf, pts[i].x, pts[i].y, 4)) return null
        }
        return pts
      }

      let extra = 0
      let pts = tryPlace(extra)
      let guard = 0
      while (!pts && guard < 120) {
        extra += 6
        pts = tryPlace(extra)
        guard += 1
      }
      if (!pts) {
        extra += 24
        pts = leaves.map((lf) => {
          const o = offsets.get(lf)
          return {
            lf,
            x: b.node.x + o.dx + ux * extra,
            y: b.node.y + o.dy + uy * extra,
          }
        })
      }
      pts.forEach((p) => {
        p.lf.x = p.x
        p.lf.y = p.y
        settled.push(p.lf)
      })
    })
  }

  // 4) 汇总包围盒；宽度略超时整体轻微缩放适配容器，超太多则保留原尺寸并横向滚动
  const all = [root]
  branches.forEach((b) => {
    all.push(b.node)
    b.leaves.forEach((l) => all.push(l))
  })

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  all.forEach((o) => {
    minX = Math.min(minX, o.x - o.w / 2)
    maxX = Math.max(maxX, o.x + o.w / 2)
    minY = Math.min(minY, o.y - o.h / 2)
    maxY = Math.max(maxY, o.y + o.h / 2)
  })

  let k = 1
  const availW = Math.max(120, boxW - pad * 2)
  let contentW = maxX - minX
  if (contentW > availW) {
    const fit = availW / contentW
    // 轻微超宽（需缩放不超过 20%）就整体缩一点，避免横向滚动
    if (fit >= 0.8) k = fit
  }
  if (k < 1) {
    all.forEach((o) => {
      o.x *= k
      o.y *= k
      o.w *= k
      o.h *= k
      o.fs *= k
      o.lineH *= k
    })
    minX *= k
    maxX *= k
    minY *= k
    maxY *= k
    contentW *= k
  }

  const contentH = maxY - minY
  const canvasW = Math.max(boxW, Math.ceil(contentW + pad * 2))
  const canvasH = Math.ceil(contentH + pad * 2)
  const offX = (canvasW - contentW) / 2 - minX
  const offY = pad - minY

  const nodeResult = new Map()
  const nodes = all.map((o, idx) => {
    const cx = o.x + offX
    const cy = o.y + offY
    const res = {
      id: idx,
      text: o.text,
      kind: o.kind,
      left: round1(cx - o.w / 2),
      top: round1(cy - o.h / 2),
      w: round1(o.w),
      h: round1(o.h),
      fs: Math.round(o.fs * 100) / 100,
      lineH: Math.round(o.lineH * 100) / 100,
      bg: o.kind === 'root' ? MIND_ROOT_BG : o.color.bg,
      fg: o.kind === 'root' ? MIND_ROOT_FG : MIND_NODE_FG,
      radius: o.kind === 'root' ? 999 : Math.max(3, Math.round(o.h * 0.16)),
      cx: round1(cx),
      cy: round1(cy),
    }
    nodeResult.set(o, res)
    return res
  })

  const edges = []
  const addEdge = (from, to, width, color) => {
    const dx = to.cx - from.cx
    const dy = to.cy - from.cy
    const len = Math.sqrt(dx * dx + dy * dy)
    edges.push({
      left: from.cx,
      top: round1(from.cy - width / 2),
      len: round1(len),
      deg: Math.round((Math.atan2(dy, dx) * 180) / Math.PI * 100) / 100,
      width: Math.max(1.6, Math.round(width * 10) / 10),
      color,
    })
  }
  branches.forEach((b) => {
    const bn = nodeResult.get(b.node)
    addEdge(nodeResult.get(root), bn, 3.4 * k, b.color.bg)
    b.leaves.forEach((lf) => addEdge(bn, nodeResult.get(lf), 2.6 * k, b.color.bg))
  })

  return { width: canvasW, height: canvasH, nodes, edges }
}
