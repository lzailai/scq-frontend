// 本地学习记录：收藏、背会、间隔复习、打卡统计。
// 数据只存在本机本地存储，不上传；统一读写入口，供读页 / 我的页 / 首页复用。
const FAV_KEY = 'scq_fav'
const RECITE_KEY = 'scq_recite'
const CHECKIN_KEY = 'scq_checkin'
const STAT_KEY = 'scq_stats'
const RECORD_KEYS = [FAV_KEY, RECITE_KEY, CHECKIN_KEY, STAT_KEY]

// 1 / 2 / 4 / 7 / 15 天间隔递进，共 5 次复习
export const REVIEW_INTERVALS = [1, 2, 4, 7, 15]
const DAY_MS = 86400000

function read(key, fallback) {
  try {
    const v = uni.getStorageSync(key)
    return v && typeof v === 'object' ? v : fallback
  } catch (e) { /* ignore */ }
  return fallback
}

function write(key, val) {
  try { uni.setStorageSync(key, val) } catch (e) { /* ignore */ }
}

export function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

export function ymdOf(d) {
  const date = d instanceof Date ? d : new Date(d)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayYmd() {
  return ymdOf(new Date())
}

function ymdToDayNum(ymd) {
  const p = String(ymd || '').split('-')
  if (p.length !== 3) return NaN
  const y = Number(p[0]), m = Number(p[1]), d = Number(p[2])
  if (!y || !m || !d) return NaN
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS)
}

function addDaysYmd(ymd, n) {
  const num = ymdToDayNum(ymd)
  if (isNaN(num)) return ''
  const d = new Date((num + n) * DAY_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

// 收藏列表：按加入时间倒序；兼容读页旧格式 { "诗名|作者": { t, a } }（无 at）
export function getFavorites() {
  const f = read(FAV_KEY, {})
  return Object.keys(f).map((key, order) => ({
    key,
    t: f[key] && f[key].t ? f[key].t : key.split('|')[0],
    a: f[key] && f[key].a ? f[key].a : (key.split('|')[1] || ''),
    at: f[key] && f[key].at ? f[key].at : 0,
    order,
  })).sort((x, y) => (y.at - x.at) || (y.order - x.order))
}

export function favoriteCount() {
  return getFavorites().length
}

// 兼容旧格式 { t, a, at }：补齐 stage / log / next，不丢已有记录
function normalizeRecite(key, raw, now) {
  const ymd = ymdToDayNum(now)
  const atDate = raw && raw.at ? new Date(raw.at) : new Date()
  const atYmd = ymdOf(isNaN(atDate.getTime()) ? new Date() : atDate)
  const stage = raw && typeof raw.stage === 'number' ? Math.min(REVIEW_INTERVALS.length, Math.max(0, raw.stage)) : 0
  const log = raw && Array.isArray(raw.log) && raw.log.length ? raw.log.slice() : [atYmd]
  const next = raw && raw.next ? raw.next : (stage >= REVIEW_INTERVALS.length ? '' : addDaysYmd(atYmd, REVIEW_INTERVALS[stage]))
  return {
    t: (raw && raw.t) || key.split('|')[0],
    a: (raw && raw.a) || (key.split('|')[1] || ''),
    at: (raw && raw.at) || 0,
    stage,
    log,
    next,
    _due: stage < REVIEW_INTERVALS.length && !!next && ymd >= ymdToDayNum(next),
  }
}

export function reciteState(key, now = todayYmd()) {
  const all = read(RECITE_KEY, {})
  if (!all[key]) return { state: 'new', r: null }
  const r = normalizeRecite(key, all[key], now)
  if (r.stage >= REVIEW_INTERVALS.length) return { state: 'done', r }
  return { state: r._due ? 'due' : 'wait', r }
}

// 背会列表：按最近一次背会 / 复习日期倒序
export function reciteList(now = todayYmd()) {
  const all = read(RECITE_KEY, {})
  return Object.keys(all).map((key) => {
    const r = normalizeRecite(key, all[key], now)
    const state = r.stage >= REVIEW_INTERVALS.length ? 'done' : (r._due ? 'due' : 'wait')
    const last = r.log[r.log.length - 1] || ''
    return {
      key,
      t: r.t,
      a: r.a,
      at: r.at,
      stage: r.stage,
      next: r.next,
      last,
      state,
    }
  }).sort((x, y) => (x.last === y.last ? y.at - x.at : (x.last > y.last ? -1 : 1)))
}

export function reciteCount() {
  return Object.keys(read(RECITE_KEY, {})).length
}

export function dueRecites(now = todayYmd()) {
  return reciteList(now).filter((x) => x.state === 'due')
}

// 背会：首次写入并进入 1 / 2 / 4 / 7 / 15 天复习队列，当天算打卡
export function markRecited(key, poem, now = todayYmd()) {
  const all = read(RECITE_KEY, {})
  if (all[key]) return { changed: false, r: all[key] }
  const r = {
    t: poem.t || key.split('|')[0],
    a: poem.a || (key.split('|')[1] || ''),
    at: Date.now(),
    stage: 0,
    log: [now],
    next: addDaysYmd(now, REVIEW_INTERVALS[0]),
  }
  all[key] = r
  write(RECITE_KEY, all)
  checkInToday(now)
  return { changed: true, r, toast: `背会了！${REVIEW_INTERVALS[0]} 天后提醒复习` }
}

// 完成一次复习：仅在到期时推进阶段并重算下次日期，当天算打卡
export function markReviewed(key, now = todayYmd()) {
  const st = reciteState(key, now)
  if (st.state !== 'due') return { changed: false, r: st.r }
  const { _due, ...r } = st.r
  const all = read(RECITE_KEY, {})
  r.stage += 1
  if (r.log[r.log.length - 1] !== now) r.log = r.log.concat([now])
  r.next = r.stage < REVIEW_INTERVALS.length ? addDaysYmd(now, REVIEW_INTERVALS[r.stage]) : ''
  all[key] = r
  write(RECITE_KEY, all)
  checkInToday(now)
  const done = r.stage >= REVIEW_INTERVALS.length
  return {
    changed: true,
    r,
    done,
    toast: done ? '五次复习都完成了，已掌握' : `复习打卡，下次 ${r.next}`,
  }
}

export function removeRecite(key) {
  const all = read(RECITE_KEY, {})
  if (!all[key]) return false
  delete all[key]
  write(RECITE_KEY, all)
  return true
}

// 打卡日期：YYYY-MM-DD -> 时间戳
export function checkInToday(now = todayYmd()) {
  const c = read(CHECKIN_KEY, {})
  if (c[now]) return false
  c[now] = Date.now()
  write(CHECKIN_KEY, c)
  return true
}

export function getCheckins() {
  return Object.keys(read(CHECKIN_KEY, {})).filter((k) => !isNaN(ymdToDayNum(k))).sort()
}

export function isCheckedIn(ymd) {
  return !!read(CHECKIN_KEY, {})[ymd]
}

// 连续：今天或昨天起往前连续数；累计：去重后的打卡天数
export function checkinStats(now = todayYmd()) {
  const set = new Set(getCheckins())
  const yesterday = addDaysYmd(now, -1)
  let cursor = set.has(now) ? now : (set.has(yesterday) ? yesterday : '')
  let streak = 0
  while (cursor && set.has(cursor)) {
    streak += 1
    cursor = addDaysYmd(cursor, -1)
  }
  return { streak, total: set.size }
}

// 清空学习记录（含背会与打卡），不触碰 scq_settings 偏好设置
export function clearRecords() {
  for (const key of RECORD_KEYS) {
    try { uni.removeStorageSync(key) } catch (e) { /* ignore */ }
  }
}
