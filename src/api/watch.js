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
