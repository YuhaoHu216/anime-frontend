import request from '@/utils/request'

export function getReviews(params) {
  return request.get('/admin/reviews', { params })
}

export function reviewAnime(id, reviewStatus, reviewComment) {
  return request.post(`/admin/review/${id}`, null, { params: { reviewStatus, reviewComment } })
}

export function getTags() {
  return request.get('/admin/tags')
}

export function createTag(name) {
  return request.post('/admin/tags', null, { params: { name } })
}

export function deleteTag(id) {
  return request.delete(`/admin/tags/${id}`)
}
