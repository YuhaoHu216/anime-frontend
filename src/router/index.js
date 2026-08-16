import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/',
    component: () => import('@/components/layout/AppLayout.vue'),
    redirect: '/home',
    children: [
      { path: 'home', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: '首页' } },

      // 动漫
      { path: 'anime', name: 'AnimeList', component: () => import('@/views/anime/AnimeList.vue'), meta: { title: '动漫浏览' } },
      { path: 'anime/submit', name: 'AnimeAdd', component: () => import('@/views/anime/AnimeAdd.vue'), meta: { title: '提交动漫', auth: true } },
      { path: 'anime/:id', name: 'AnimeDetail', component: () => import('@/views/anime/AnimeDetail.vue'), meta: { title: '动漫详情' } },
      { path: 'anime/:id/edit', name: 'AnimeEdit', component: () => import('@/views/anime/AnimeEdit.vue'), meta: { title: '编辑动漫', auth: true } },

      // 收藏夹
      { path: 'collections', name: 'CollectionList', component: () => import('@/views/collection/CollectionList.vue'), meta: { title: '我的收藏', auth: true } },
      { path: 'collections/:id', name: 'CollectionDetail', component: () => import('@/views/collection/CollectionDetail.vue'), meta: { title: '收藏夹详情', auth: true } },

      // 追番
      { path: 'watch', name: 'WatchDashboard', component: () => import('@/views/watch/WatchDashboard.vue'), meta: { title: '追番记录', auth: true } },
      { path: 'watch/calendar', name: 'WatchCalendar', component: () => import('@/views/watch/WatchCalendar.vue'), meta: { title: '追番日历', auth: true } },

      // 个人中心
      { path: 'profile', name: 'Profile', component: () => import('@/views/Profile.vue'), meta: { title: '个人中心', auth: true } },

      // 管理
      { path: 'admin/reviews', name: 'ReviewList', component: () => import('@/views/admin/ReviewList.vue'), meta: { title: '审核管理', auth: true, role: 'admin' } },
      { path: 'admin/tags', name: 'TagManage', component: () => import('@/views/admin/TagManage.vue'), meta: { title: '标签管理', auth: true, role: 'admin' } },
    ],
  },

  // 分享页（公开，无需登录）
  { path: '/share/:account', name: 'ShareProfile', component: () => import('@/views/ShareProfile.vue'), meta: { title: '分享主页' } },
  { path: '/share/collections/:id', name: 'ShareCollection', component: () => import('@/views/ShareCollection.vue'), meta: { title: '公开收藏夹' } },

  // 独立页面
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { title: '登录' } },
  { path: '/register', name: 'Register', component: () => import('@/views/Register.vue'), meta: { title: '注册' } },

  // 404
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/views/NotFound.vue'), meta: { title: '404' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  // 设置页面标题
  document.title = to.meta.title ? `${to.meta.title} - 动漫追番` : '动漫追番'

  const userStore = useUserStore()

  // 有 token 但无 userInfo，先获取用户信息（无论页面是否需要认证）
  if (userStore.token && !userStore.userInfo) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      userStore.logout()
      // 仅当目标页面需要认证时才拦截跳转登录页
      if (to.meta.auth) {
        return next({ path: '/login', query: { redirect: to.fullPath } })
      }
    }
  }

  // 需要认证
  if (to.meta.auth) {
    if (!userStore.token) {
      return next({ path: '/login', query: { redirect: to.fullPath } })
    }

    // 需要管理员角色
    if (to.meta.role === 'admin' && userStore.userInfo?.role !== 'admin') {
      ElMessage.error('无权访问')
      return next({ path: '/home' })
    }
  }

  // 已登录用户访问登录/注册页 → 跳首页
  if ((to.name === 'Login' || to.name === 'Register') && userStore.token) {
    return next({ path: '/home' })
  }

  next()
})

export default router
