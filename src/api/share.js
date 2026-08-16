import request from '@/utils/request'

/**
 * 获取公开主页（个人信息 + 公开收藏夹 + 追番统计/最近记录）
 * @param {string} account - 用户账号
 * @param {object} params - { startDate, endDate } 追番热力图日期范围
 */
export function getShareProfile(account, params) {
  return request.get(`/share/${account}`, { params })
}

/**
 * 获取公开收藏夹内容
 * @param {number} collectionId
 * @param {object} params - { page, pageSize }
 */
export function getPublicCollectionItems(collectionId, params) {
  return request.get(`/share/collections/${collectionId}/items`, { params })
}
