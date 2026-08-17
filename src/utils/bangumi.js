import { parseDurationToSeconds } from './duration'

/**
 * Bangumi（番组计划）URL 解析工具
 */

const URL_PATTERNS = [
  /bangumi\.tv\/subject\/(\d+)/,
  /bgm\.tv\/subject\/(\d+)/,
  /api\.bgm\.tv\/.*?subjects\/(\d+)/,
]

/**
 * 从 Bangumi URL 中提取 subject ID
 * @param {string} url - Bangumi URL 或纯数字 ID
 * @returns {string|null} subject ID，无法识别时返回 null
 */
export function extractSubjectId(url) {
  if (!url) return null

  // 纯数字 ID
  if (/^\d+$/.test(url.trim())) {
    return url.trim()
  }

  for (const pattern of URL_PATTERNS) {
    const match = url.match(pattern)
    if (match) return match[1]
  }

  return null
}

/**
 * 判断是否为有效的 Bangumi URL
 * @param {string} url
 * @returns {boolean}
 */
export function isValidBangumiUrl(url) {
  return extractSubjectId(url) !== null
}

/**
 * 去除 HTML 标签，保留纯文本
 * @param {string} html
 * @returns {string}
 */
export function stripHtmlTags(html) {
  if (!html) return ''
  return html.replace(/<[^>]*>/g, '').trim()
}

/**
 * 从 Bangumi infobox 中提取官网链接
 * @param {Array} infobox - Bangumi API 返回的 infobox 数组
 * @returns {string|null}
 */
export function extractWebsiteFromInfobox(infobox) {
  if (!Array.isArray(infobox)) return null

  const websiteKeys = ['官方网站', 'Official Website', '官网', '公式サイト']

  for (const item of infobox) {
    if (websiteKeys.includes(item.key)) {
      if (typeof item.value === 'string') return item.value
      if (Array.isArray(item.value) && item.value.length > 0) {
        return item.value[0].v || item.value[0]
      }
    }
  }

  return null
}

/**
 * 将 Bangumi 剧集元素转换为表单剧集结构
 * @param {Object} bgm - Bangumi episode 元素（ep/sort/name/name_cn/duration/airdate）
 * @param {number} [spIndex] - 番外序号（本篇不传）
 * @param {number} [epOffset=0] - 本篇集号偏移，第一集为第0集时使编号跟随官方从 0 开始
 * @returns {Object} { epNo, name, airDate, duration, sort }
 */
export function convertBangumiEpisode(bgm, spIndex, epOffset = 0) {
  const ep = bgm.ep
  const sort = bgm.sort
  const isMain = (bgm.type ?? 0) === 0
  let epNo
  if (isMain) {
    // 本篇：用 ep（正整数集号），缺失时回退 sort；数字集号按 epOffset 偏移以跟随官方编号
    if (ep !== null && ep !== undefined && String(ep).trim() !== '') {
      const epNum = Number(ep)
      epNo = Number.isFinite(epNum) ? String(epNum + epOffset) : String(ep)
    } else {
      epNo = String(sort ?? '')
    }
  } else {
    // 特别篇/番外：用「SP:序号」形式，避免与正片数字集号混淆
    epNo = `SP:${spIndex}`
  }
  return {
    epNo,
    name: bgm.name_cn || bgm.name || '',
    airDate: bgm.airdate || '',
    duration: parseDurationToSeconds(bgm.duration),
    sort: Number(sort ?? 0),
  }
}
