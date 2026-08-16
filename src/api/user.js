import request from '@/utils/request'

export function register(data) {
  return request.post('/user/register', data)
}

export function login(account, password) {
  return request.post('/user/login', null, { params: { account, password } })
}

export function getCurrentUser() {
  return request.get('/user/me')
}

export function updateProfile(data) {
  return request.put('/user/profile', data)
}

export function changePassword(oldPassword, newPassword) {
  return request.put('/user/password', null, { params: { oldPassword, newPassword } })
}

export function getPrivacy() {
  return request.get('/user/privacy')
}

export function updatePrivacy(data) {
  return request.put('/user/privacy', data)
}
