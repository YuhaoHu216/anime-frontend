// 审核状态
export const REVIEW_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export const REVIEW_STATUS_MAP = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
}

// 动漫播出状态
export const ANIME_STATE = {
  AIRING: 'airing',
  FINISHED: 'finished',
  UPCOMING: 'upcoming',
}

export const ANIME_STATE_MAP = {
  airing: '连载中',
  finished: '已完结',
  upcoming: '未开播',
}

// 用户角色
export const USER_ROLE = {
  USER: 'user',
  ADMIN: 'admin',
}
