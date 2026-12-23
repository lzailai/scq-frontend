// 本地学习记录：收藏、背会、打卡、统计。
// 数据只存在本机本地存储，不上传；目前仅「收藏」启用，其余键为后续功能预留。
const FAV_KEY = 'scq_fav'
const RECITE_KEY = 'scq_recite'
const CHECKIN_KEY = 'scq_checkin'
const STAT_KEY = 'scq_stats'
const RECORD_KEYS = [FAV_KEY, RECITE_KEY, CHECKIN_KEY, STAT_KEY]

function read(key, fallback) {
  try {
    const v = uni.getStorageSync(key)
    return v && typeof v === 'object' ? v : fallback
  } catch (e) { /* ignore */ }
  return fallback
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

// 清空学习记录（背会/打卡/统计一并预留），不触碰 scq_settings 偏好设置
export function clearRecords() {
  for (const key of RECORD_KEYS) {
    try { uni.removeStorageSync(key) } catch (e) { /* ignore */ }
  }
}
