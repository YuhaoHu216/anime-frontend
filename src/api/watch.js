import request from '@/utils/request'

export function addWatchLog(data) {
  return request.post('/watch/log', data)
}

export function updateWatchLog(id, data) {
  return request.put(`/watch/log/${id}`, data)
}

export function deleteWatchLog(id) {
  return request.delete(`/watch/log/${id}`)
}

export function getWatchLogs(params) {
  return request.get('/watch/logs', { params })
}

export function getWatchLogsByDate(date) {
  return request.get('/watch/logs/date', { params: { date } })
}

export function getWatchCalendar(year, month) {
  return request.get('/watch/calendar', { params: { year, month } })
}

/**
 * 获取追番统计数据（统计卡片 + 每日集数热力图数据）
 * @param {string} startDate - 起始日期 yyyy-MM-dd
 * @param {string} endDate   - 结束日期 yyyy-MM-dd
 * @returns  { totalAnime, totalEpisodes, monthEpisodes, streakDays, dailyStats }
 */
export function getWatchStats(startDate, endDate) {
  return request.get('/watch/stats', { params: { startDate, endDate } })
}

/**
 * 获取最近 N 条追番记录（含动漫名称）
 * @param {number} limit - 返回条数，默认 5
 */
export function getRecentLogs(limit = 5) {
  return request.get('/watch/logs/recent', { params: { limit } })
}

/**
 * 获取某动漫的追番进度（已看到的集数，无记录返回 0）
 * @param {number} animeId
 */
export function getWatchProgress(animeId) {
  return request.get(`/watch/progress/${animeId}`)
}
