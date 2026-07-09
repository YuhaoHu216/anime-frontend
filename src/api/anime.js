import request from '@/utils/request'

export function prepareAnime() {
  return request.post('/anime/prepare')
}

export function searchAnime(params) {
  return request.get('/anime/search', { params })
}

export function getAnimeById(id) {
  return request.get(`/anime/info/${id}`)
}

export function addAnime(data) {
  return request.post('/anime/add', data)
}

export function updateAnime(data) {
  return request.put('/anime/update', data)
}

export function deleteAnime(id) {
  return request.delete(`/anime/${id}`)
}

export function submitAnime(data) {
  return request.post('/anime/submit', data)
}

export function getMySubmissions(params) {
  return request.get('/anime/my-submissions', { params })
}
