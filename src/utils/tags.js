import { pinyin } from 'pinyin-pro'

/**
 * 获取标签名的分组字母（大写 A-Z 或 #）。
 * 中文按拼音首字母，英文/数字按首字符，其它归 #。
 */
export function getInitial(name) {
  if (!name) return '#'
  const first = String(name).trim().charAt(0)
  if (!first) return '#'
  if (/[a-zA-Z]/.test(first)) return first.toUpperCase()
  if (/[一-龥]/.test(first)) {
    const py = pinyin(first, { toneType: 'none', type: 'array' })
    const initial = (py[0] || '').charAt(0).toUpperCase()
    return /[A-Z]/.test(initial) ? initial : '#'
  }
  return '#'
}

/** 按拼音全拼升序排序标签（返回新数组，不改原数组）。 */
export function sortTagsByName(tags) {
  return [...(tags || [])].sort((a, b) => {
    const pa = pinyin(String(a.name || ''), { toneType: 'none', type: 'array' }).join('')
    const pb = pinyin(String(b.name || ''), { toneType: 'none', type: 'array' }).join('')
    return pa.localeCompare(pb)
  })
}

/**
 * 将标签按首字母分组，返回 [{ letter, tags }]。
 * 字母按 A-Z 升序，# 排最后，组内按拼音排序。
 */
export function groupTagsByInitial(tags) {
  const groups = {}
  for (const tag of tags || []) {
    const letter = getInitial(tag.name)
    if (!groups[letter]) groups[letter] = []
    groups[letter].push(tag)
  }
  return Object.keys(groups)
    .map(letter => ({ letter, tags: sortTagsByName(groups[letter]) }))
    .sort((a, b) => {
      if (a.letter === '#') return 1
      if (b.letter === '#') return -1
      return a.letter.localeCompare(b.letter)
    })
}
