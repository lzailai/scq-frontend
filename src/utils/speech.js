// 朗读引擎：H5 用浏览器 speechSynthesis；小程序用微信官方「同声传译」插件 WechatSI。
// 语速记忆在 settings.readSpeed（slow/normal/fast），同一时刻只允许一个朗读任务。
import { settings } from './settings.js'

export const SPEED_OPTIONS = [
  { key: 'slow', label: '慢', h5: 0.7, mp: 0.75 },
  { key: 'normal', label: '正常', h5: 0.85, mp: 1.0 },
  { key: 'fast', label: '快', h5: 1.15, mp: 1.3 },
]

let token = 0
let active = false
let onChange = null
let onFinish = null
// #ifndef H5
let audio = null
let queue = []
let qi = 0
// #endif

function speedOf(key) {
  const s = SPEED_OPTIONS.find((x) => x.key === key) || SPEED_OPTIONS[1]
  // #ifdef H5
  return s.h5
  // #endif
  // #ifndef H5
  return s.mp
  // #endif
}

function emit() {
  if (onChange) onChange(active)
}

export function isReading() {
  return active
}

export function stopRead() {
  token++
  active = false
  onFinish = null
  // #ifdef H5
  if (typeof speechSynthesis !== 'undefined') {
    try { speechSynthesis.cancel() } catch (e) { /* ignore */ }
  }
  // #endif
  // #ifndef H5
  if (audio) {
    try { audio.stop(); audio.destroy() } catch (e) { /* ignore */ }
    audio = null
  }
  queue = []
  qi = 0
  // #endif
  emit()
}

/** 切换语速：小程序立即作用于当前播放，H5 需由调用方传入 retryText 重播 */
export function setReadSpeed(key, retryText, onDone) {
  settings.readSpeed = key
  // #ifdef H5
  if (active && retryText) startRead(retryText, onChange, onDone)
  // #endif
  // #ifndef H5
  if (audio) {
    try { audio.playbackRate = speedOf(key) } catch (e) { /* ignore */ }
  }
  // #endif
}

export function startRead(text, onState, onDone) {
  stopRead()
  if (onState) onChange = onState
  onFinish = typeof onDone === 'function' ? onDone : null
  if (!text) return
  active = true
  const my = token
  emit()

  // #ifdef H5
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
    active = false
    emit()
    uni.showToast({ title: '当前环境不支持朗读', icon: 'none' })
    return
  }
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  u.rate = speedOf(settings.readSpeed)
  u.onend = () => {
    if (my !== token) return
    active = false
    emit()
    if (onFinish) onFinish()
  }
  u.onerror = () => {
    if (my !== token) return
    active = false
    emit()
    uni.showToast({ title: '朗读失败', icon: 'none' })
  }
  speechSynthesis.speak(u)
  // #endif

  // #ifndef H5
  let plugin
  try {
    plugin = requirePlugin('WechatSI')
  } catch (e) {
    active = false
    emit()
    uni.showToast({ title: '请在小程序后台添加「同声传译」插件', icon: 'none' })
    return
  }
  if (!plugin || !plugin.textToSpeech) {
    active = false
    emit()
    uni.showToast({ title: '语音插件未就绪', icon: 'none' })
    return
  }
  // 插件单次合成对文本长度有限制（超过约 50 字易报 -20003），按标点切成 ≤40 字片段顺序播放
  queue = splitForTTS(text, 40)
  qi = 0
  playNext(my, plugin)
  // #endif
}

// #ifndef H5
function splitForTTS(text, maxLen) {
  const out = []
  const breaks = '，。！？；：、,.!?;: '
  let buf = ''
  for (const ch of String(text)) {
    buf += ch
    if (buf.length >= maxLen || (breaks.indexOf(ch) >= 0 && buf.length >= 12)) {
      const seg = buf.trim()
      if (seg) out.push(seg)
      buf = ''
    }
  }
  const tail = buf.trim()
  if (tail) out.push(tail)
  return out
}

function playNext(my, plugin) {
  if (my !== token || !active) return
  if (qi >= queue.length) {
    active = false
    emit()
    if (onFinish) onFinish()
    return
  }
  const content = queue[qi++]
  plugin.textToSpeech({
    lang: 'zh_CN',
    tts: true,
    content,
    success: (res) => {
      if (my !== token || !active) return
      if (!res || !res.filename) {
        active = false
        emit()
        uni.showToast({ title: '语音合成失败', icon: 'none' })
        return
      }
      const a = uni.createInnerAudioContext()
      a.src = res.filename
      try { a.playbackRate = speedOf(settings.readSpeed) } catch (e) { /* ignore */ }
      a.onEnded(() => {
        try { a.destroy() } catch (e) { /* ignore */ }
        if (audio === a) audio = null
        playNext(my, plugin)
      })
      a.onError(() => {
        try { a.destroy() } catch (e) { /* ignore */ }
        if (audio === a) audio = null
        if (my !== token) return
        active = false
        emit()
        uni.showToast({ title: '语音播放失败', icon: 'none' })
      })
      audio = a
      a.play()
    },
    fail: () => {
      if (my !== token) return
      active = false
      emit()
      uni.showToast({ title: '语音合成失败，请检查网络', icon: 'none' })
    },
  })
}
// #endif
