/**
 * Bangumi（番组计划）API 客户端
 * 通过 Vite 代理直连 Bangumi API，不经过后端
 */

/**
 * 根据 subject ID 获取条目详情
 * @param {string} subjectId
 * @returns {Promise<Object>} Bangumi 原始 JSON
 */
export async function fetchSubjectById(subjectId) {
  const res = await fetch(`/bgm-api/v0/subjects/${subjectId}`)
  if (!res.ok) {
    if (res.status === 404) throw new Error('未找到该 Bangumi 条目')
    throw new Error(`Bangumi API 请求失败 (${res.status})`)
  }
  return res.json()
}

/**
 * 通过代理下载封面图片
 * @param {string} imageUrl - lain.bgm.tv 的图片 URL
 * @returns {Promise<Blob|null>}
 */
export async function fetchImageAsBlob(imageUrl) {
  try {
    const url = new URL(imageUrl)
    const proxiedUrl = `/bgm-image${url.pathname}`
    const res = await fetch(proxiedUrl)
    if (!res.ok) return null
    return res.blob()
  } catch {
    return null
  }
}

/**
 * 根据 subject ID 获取该条目的剧集列表（仅本篇正片 type=0）
 * @param {string} subjectId
 * @returns {Promise<Array>} 剧集数组，元素含 ep/sort/name/name_cn/duration/airdate
 */
export async function fetchSubjectEpisodes(subjectId) {
  const res = await fetch(`/bgm-api/v0/episodes?subject_id=${subjectId}&type=0&limit=100&offset=0`)
  if (!res.ok) throw new Error(`Bangumi episodes 请求失败 (${res.status})`)
  const json = await res.json()
  return json.data || []
}
