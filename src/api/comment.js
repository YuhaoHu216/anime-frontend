import request from '@/utils/request'

export function getComments(params) {
  return request.get('/comment/list', { params })
}

export function getCommentChildren(rootId) {
  return request.get('/comment/children', { params: { rootId } })
}

export function addComment(data) {
  return request.post('/comment', data)
}

export function deleteComment(id) {
  return request.delete(`/comment/${id}`)
}

export function likeComment(data) {
  return request.post('/comment/like', data)
}

export function uploadCommentImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/file/upload-comment', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
