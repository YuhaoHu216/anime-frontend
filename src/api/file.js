import request from '@/utils/request'

export function uploadFile(file, animeId) {
  const formData = new FormData()
  formData.append('file', file)
  if (animeId != null) formData.append('animeId', animeId)
  return request.post('/file/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function getFileUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `/api/file/${path}`
}
