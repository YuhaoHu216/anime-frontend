import request from '@/utils/request'

export function getCollections() {
  return request.get('/collection/list')
}

export function createCollection(data) {
  return request.post('/collection/create', data)
}

export function updateCollection(data) {
  return request.put('/collection/update', data)
}

export function deleteCollection(id) {
  return request.delete(`/collection/${id}`)
}

export function getCollectionItems(id, page = 1, pageSize = 50) {
  return request.get(`/collection/${id}/items`, { params: { page, pageSize } })
}

export function addToCollection(collectionId, animeId) {
  return request.post(`/collection/${collectionId}/add`, null, { params: { animeId } })
}

export function removeFromCollection(collectionId, animeId) {
  return request.delete(`/collection/${collectionId}/remove/${animeId}`)
}

export function moveAnime(animeId, fromCollectionId, toCollectionId) {
  return request.put(`/collection/move/${animeId}`, null, { params: { fromCollectionId, toCollectionId } })
}
