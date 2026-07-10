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
 * 获取追番统计数据（按日聚合的集数）
 * 返回示例: [{ date: '2026-07-10', count: 5 }, ...]
 *
 * 注意：此后端接口尚未实现，当前首页使用 getWatchLogs + 客户端聚合方案。
 * 当后端实现了 GET /watch/stats?startDate=&endDate= 接口后，
 * 可直接在 Home.vue 中切换数据源，无需修改子组件。
 */
export function getWatchStats(startDate, endDate) {
  return request.get('/watch/stats', { params: { startDate, endDate } })
}
