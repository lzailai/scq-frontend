// 平仄标注（参考）：只对五七言绝句、律诗生效。
// 规则：普通话 1/2 声为平，3/4 声为仄；常见入声字（今读多平声）一律按仄，标「入」。
// 移植自原项目 site/assets/js/study.js 的 RU 表与判定逻辑，按分句数组判断是否五七言绝句/律诗。
const RU = new Set(Array.from('一七八十石日月出入国竹绿发别不雪节叶绝独落黑立学读识得急屋足菊叔北客色百夕惜积席极湿拾食实熟夺薄鹤寂白乞忆译益亦役疫逸壁碧璧滴敌笛狄的迪嫡籍集辑吉疾即级寂击激鲫戚漆膝析昔息熄锡惜袭习席隔革格阁葛国郭蝈各骨谷鹄忽斛福幅蝠伏服复腹覆蝶跌叠碟谍迭结洁杰截劫捷睫接揭协胁穴学雪薛血削约月阅悦越岳乐药跃钥略掠虐烈裂列猎劣灭蔑捏聂孽蹑业页叶液腋越粤哲折辙浙摄设舌涉说朔烁硕铄勺芍酌着桌捉卓浊拙啄茁琢灼斫作昨凿柞鹊雀确却阙缺榷屈曲麴觉角脚爵掘厥决诀绝倔崛莫寞默墨陌脉麦没末抹沫秣迫泊博搏驳帛舶薄魄拍白百柏伯泽择宅窄摘谪责赜则仄测侧册策色涩瑟啬塞得德特忒勒肋墨贼克刻客赫鹤喝渴壳各阁革割葛隔合核盒涸貉'))

const PUNCT = /[，。！？；：、,.!?;:]/
const isZe = (py) => /[ǎěǐǒǔǚàèìòùǜ]/.test(py || '')

/** 是否五七言绝句 / 律诗：每句 5 或 7 个汉字，共 4 或 8 句 */
export function isJinti(lines) {
  const clauses = (lines || []).map((l) => Array.from(String(l)).filter((c) => !PUNCT.test(c))).filter((c) => c.length)
  if (![4, 8].includes(clauses.length)) return false
  const n = clauses[0].length
  return (n === 5 || n === 7) && clauses.every((c) => c.length === n)
}

/**
 * 给已注音的格子生成平仄标记：'p' 平 / 'z' 仄 / 'r' 入声（按仄）/ '' 非汉字或不标。
 * @param {Array<Array<{char,py,isHan}>>} annLines 注音结果
 * @returns {Array<Array<string>>}
 */
export function pingzeLines(annLines) {
  return (annLines || []).map((line) => line.map((c) => {
    if (!c.isHan) return ''
    if (RU.has(c.char)) return 'r'
    return isZe(c.py) ? 'z' : 'p'
  }))
}
