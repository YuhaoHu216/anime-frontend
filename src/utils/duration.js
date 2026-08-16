/**
 * 时长转换工具：Bangumi duration 字符串 ↔ 总秒数 ↔ HH:MM:SS / MM:SS
 */

/**
 * Bangumi duration 字符串（"24m" / "1h30m" / 纯秒数）→ 总秒数
 * @param {string|number|null} str
 * @returns {number|null}
 */
export function parseDurationToSeconds(str) {
  if (str == null) return null
  if (typeof str === 'number') return Math.round(str)
  const s = String(str).trim()
  if (!s) return null
  // 冒号格式 "HH:MM:SS" / "MM:SS"
  if (s.includes(':')) {
    const parts = s.split(':').map(Number)
    if (parts.some(isNaN)) return null
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) return parts[0] * 60 + parts[1]
    return null
  }
  // 纯数字视为秒
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s))

  let total = 0
  const h = s.match(/(\d+(?:\.\d+)?)\s*(?:hours?|小时|h|时)/i)
  const m = s.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|分钟|m|分)/i)
  const sec = s.match(/(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|秒|s)/i)
  if (h) total += Math.round(parseFloat(h[1]) * 3600)
  if (m) total += Math.round(parseFloat(m[1]) * 60)
  if (sec) total += Math.round(parseFloat(sec[1]))
  return total > 0 ? total : null
}

/**
 * 总秒数 → "HH:MM:SS"（≥1小时）或 "MM:SS"
 * @param {number|null} seconds
 * @returns {string}
 */
export function formatSecondsToDuration(seconds) {
  if (seconds == null || isNaN(seconds)) return ''
  const t = Math.floor(Number(seconds))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/**
 * 用户输入 "HH:MM:SS" / "MM:SS" / 纯秒数 → 总秒数
 * @param {string|number|null} str
 * @returns {number|null}
 */
export function parseDurationInput(str) {
  if (str == null) return null
  const s = String(str).trim()
  if (!s) return null
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s))
  const parts = s.split(':').map(Number)
  if (parts.some(isNaN)) return null
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2) return parts[0] * 60 + parts[1]
  return null
}
