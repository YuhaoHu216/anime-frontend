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

/**
 * 按日期获取公开追番记录
 * @param {string} account - 用户账号
 * @param {string} date - 日期 yyyy-MM-dd
 */
export function getShareLogsByDate(account, date) {
  return request.get(`/share/${account}/logs/date`, { params: { date } })
}
