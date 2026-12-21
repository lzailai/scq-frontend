// 简繁展示：只转「读的内容」，不改界面按钮、默写答案与搜索匹配。
// 映射表由 OpenCC 词典离线生成，只收录诗库、注释、诗人简介实际用到的 3154 个字（1074 个有繁体差异），约 13KB。
import s2tMap from '../data/s2t.json'
import { settings } from './settings.js'

export function display(text) {
  if (!settings.traditional || text == null) return text
  return Array.from(String(text)).map((c) => s2tMap[c] || c).join('')
}

export function displayArray(list) {
  if (!settings.traditional || !Array.isArray(list)) return list
  return list.map(display)
}
