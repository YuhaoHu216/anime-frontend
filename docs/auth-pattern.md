# Vue3 前端鉴权方案（Token 管理最佳实践）

基于 Pinia + vue-router + axios 的完整前端鉴权方案，适用于 Vue3 + Vite 项目，可直接复用。

---

## 一、整体架构

```
┌─────────────────────────────────────────────────────┐
│                    Pinia Store                       │
│  token ──persist──► localStorage (单一数据源)        │
│  userInfo (不持久化，每次刷新重新获取)                │
│  isLoggedIn = computed(() => !!token)                │
└──────────┬────────────────────────┬─────────────────┘
           │                        │
           ▼                        ▼
    路由守卫 beforeEach       axios 请求拦截器
    • 有 token 无 userInfo   • 自动附加 Authorization
      → fetchUserInfo()     • 401 → token 过期处理
    • meta.auth 页面拦截     • 业务 code 统一处理
    • 已登录禁访 Login
```

**核心原则：token 只有一个数据源——Pinia store。任何地方都不直接操作 localStorage。**

---

## 二、文件清单

```
src/
├── stores/user.js          # 用户状态管理
├── utils/request.js        # axios 实例 + 拦截器
├── router/index.js         # 路由配置 + 守卫
├── api/user.js             # 用户相关 API（登录/注册/获取信息/登出）
└── views/Login.vue         # 登录页面
```

---

## 三、User Store（`stores/user.js`）

```js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentUser } from '@/api/user'

export const useUserStore = defineStore('user', () => {
  const token = ref('')
  const userInfo = ref(null)

  const isLoggedIn = computed(() => !!token.value)

  function setToken(val) {
    token.value = val
  }

  function setUserInfo(obj) {
    userInfo.value = obj
  }

  /** 登出：同时清除 token 和 userInfo，持久化插件自动同步到 localStorage */
  function logout() {
    token.value = ''
    userInfo.value = null
  }

  /** 获取当前用户信息（需先有 token） */
  async function fetchUserInfo() {
    const res = await getCurrentUser()
    userInfo.value = res.data
  }

  return { token, userInfo, isLoggedIn, setToken, setUserInfo, logout, fetchUserInfo }
}, {
  persist: {
    key: 'app-user',       // localStorage key，每个项目用不同名称
    pick: ['token'],       // 只持久化 token，userInfo 每次刷新后重新获取
  },
})
```

### 设计要点

| 决策 | 原因 |
|------|------|
| `pick: ['token']`，不持久化 `userInfo` | userInfo 可能包含过期数据（角色变更等），每次刷新重新获取保证一致性 |
| `logout()` 同时清空 token 和 userInfo | 避免退出后残留旧用户信息 |
| `isLoggedIn` 仅判断 `!!token` | 简单可靠，不依赖 userInfo 是否存在 |
| 持久化 key 用 `'app-user'` | 每个项目使用不同的 key，避免多项目 localStorage 冲突 |

---

## 四、Axios 请求实例（`utils/request.js`）

```js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

// ========== 请求拦截器：自动附加 token ==========
request.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ========== 缓存 router 引用（避免循环依赖）==========
let router = null
export function injectRouter(r) {
  router = r
}

// ========== 响应拦截器：统一处理业务 code 和 401 ==========
request.interceptors.response.use(
  (response) => {
    const { data } = response
    if (data.code === 1) {          // 根据后端约定调整成功 code
      return data
    }
    ElMessage.error(data.msg || '操作失败')
    return Promise.reject(new Error(data.msg || '操作失败'))
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response
      if (status === 401) {
        const userStore = useUserStore()
        // ★ 关键：区分"本来就没登录"和"token 过期"
        if (!userStore.token) {
          // 未登录用户访问公开 API，静默处理
          return Promise.reject(error)
        }
        // 已登录用户 token 过期 → 清除状态 → 跳转登录
        ElMessage.error('登录已过期，请重新登录')
        userStore.logout()
        if (router) {
          router.push('/login')
        } else {
          window.location.href = '/login'
        }
      } else {
        ElMessage.error(data?.msg || `请求失败 (${status})`)
      }
    } else if (error.code === 'ECONNABORTED') {
      ElMessage.error('请求超时，请稍后重试')
    } else {
      ElMessage.error('网络错误，请检查网络连接')
    }
    return Promise.reject(error)
  },
)

export default request
```

### 设计要点

| 决策 | 原因 |
|------|------|
| `injectRouter()` 模式 | request.js 和 router 互相引用会导致循环依赖。通过在 router 初始化后调用 `injectRouter(router)` 注入引用，打破循环 |
| 401 区分"未登录"和"token 过期" | 公开页面（如首页）可能被未登录用户访问，API 返回 401 不应该弹错误提示或跳登录 |
| token 过期时同时执行 `logout()` 和 `router.push()` | 确保 store 状态和页面同步清除 |
| 业务成功 code 可配置 | 不同后端可能用 `code === 1` 或 `code === 200`，按需修改 |

---

## 五、路由守卫（`router/index.js`）

```js
import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { injectRouter } from '@/utils/request'

const routes = [
  {
    path: '/',
    component: () => import('@/components/layout/AppLayout.vue'),
    redirect: '/home',
    children: [
      // 公开页面：不需要登录
      { path: 'home', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: '首页' } },

      // 需要登录的页面
      { path: 'profile', name: 'Profile', component: () => import('@/views/Profile.vue'), meta: { title: '个人中心', auth: true } },

      // 需要管理员角色
      { path: 'admin/users', name: 'UserManage', component: () => import('@/views/admin/UserManage.vue'), meta: { title: '用户管理', auth: true, role: 'admin' } },
    ],
  },

  // 独立页面（登录/注册/404）
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { title: '登录' } },
  { path: '/register', name: 'Register', component: () => import('@/views/Register.vue'), meta: { title: '注册' } },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/views/NotFound.vue'), meta: { title: '404' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

// ★ 注入 router 引用，使 401 拦截器能执行 router.push()
injectRouter(router)

// ========== 路由守卫 ==========
router.beforeEach(async (to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - App` : 'App'

  const userStore = useUserStore()

  // 第一步：有 token 但无 userInfo → 自动获取用户信息
  if (userStore.token && !userStore.userInfo) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      userStore.logout()
      // 仅拦截需要认证的页面，公开页面仍然放行
      if (to.meta.auth) {
        return next({ path: '/login', query: { redirect: to.fullPath } })
      }
    }
  }

  // 第二步：需要认证的页面 → 检查 token
  if (to.meta.auth) {
    if (!userStore.token) {
      return next({ path: '/login', query: { redirect: to.fullPath } })
    }

    // 可选：角色检查
    if (to.meta.role && userStore.userInfo?.role !== to.meta.role) {
      ElMessage.error('无权访问')
      return next({ path: '/home' })
    }
  }

  // 第三步：已登录用户访问登录/注册页 → 重定向到首页
  if ((to.name === 'Login' || to.name === 'Register') && userStore.token) {
    return next({ path: '/home' })
  }

  next()
})

export default router
```

### 设计要点

| 决策 | 原因 |
|------|------|
| `meta.auth` 标记需认证页面 | 灵活控制每个路由是否需要登录，支持公开页面和认证页面共存 |
| 获取 userInfo 失败时仅拦截 `meta.auth` 页面 | 公开页面（如首页）即使 token 失效也应正常展示，不应强制跳登录 |
| 第三步在第二步之后 | 先确保认证页面被保护，再处理已登录用户不应访问登录页的情况 |
| `redirect` 参数携带目标路径 | 登录成功后回跳到用户原本想访问的页面 |

---

## 六、API 文件（`api/user.js`）

```js
import request from '@/utils/request'

export function login(account, password) {
  return request.post('/user/login', null, { params: { account, password } })
}

export function register(data) {
  return request.post('/user/register', data)
}

export function getCurrentUser() {
  return request.get('/user/me')
}

export function logout() {
  return request.post('/user/logout')
}
```

### 要点
- 所有 API 函数使用统一的 `request` 实例，不要各自创建 axios 实例
- 使用 named exports，不要包装成对象（tree-shaking 友好）
- 不要在 API 文件中处理 token——token 由 `request.js` 拦截器统一处理

---

## 七、登录页面（`views/Login.vue` 关键逻辑）

```js
import { useUserStore } from '@/stores/user'
import { login } from '@/api/user'

const userStore = useUserStore()

async function handleLogin() {
  // 1. 表单校验...
  try {
    // 2. 调用登录 API
    const res = await login(form.account, form.password)

    // 3. ★ 先存 token（此时 store 自动持久化到 localStorage）
    userStore.setToken(res.data)

    // 4. ★ 获取用户信息（依赖 token 的 API）
    await userStore.fetchUserInfo()

    // 5. 跳转到目标页面
    const redirect = route.query.redirect || '/home'
    router.push(redirect)
  } catch {
    // 错误已在拦截器处理
  }
}
```

### 要点
- `setToken` → `fetchUserInfo` 的顺序不能颠倒：fetchUserInfo 需要 token 才能请求
- 不要在 Login.vue 中手动操作 localStorage，一切通过 store

---

## 八、SSE / WebSocket 的 Token 处理

对于不使用 axios 的请求（如 SSE、WebSocket），从 store 读取 token：

```js
import { useUserStore } from '@/stores/user'

// 不要在模块顶层调用 useUserStore()，在函数内部调用
const getToken = () => {
  const userStore = useUserStore()
  return userStore.token || ''
}

// SSE 请求示例
const sseFetch = (url) => {
  const token = getToken()
  return fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}
```

---

## 九、常见错误及避免方法

### ❌ 错误 1：直接操作 localStorage

```js
// 不要这样做
localStorage.setItem('token', res.data)
localStorage.getItem('token')
localStorage.removeItem('token')
```

**后果**：绕过了 Pinia 持久化，导致 store 状态与实际存储不一致，登出时可能清不干净。

**正确做法**：始终通过 `userStore.setToken()` / `userStore.logout()` 操作。

---

### ❌ 错误 2：路由守卫中只检查 token 是否存在

```js
// 不要这样做
const token = localStorage.getItem('token')
if (!token) return next('/login')
return true  // token 过期也会放行！
```

**后果**：过期的 token 仍然在 localStorage 中（字符串非空），路由守卫放行，用户进入页面后所有 API 报 401。

**正确做法**：通过 `fetchUserInfo()` 验证 token 是否仍然有效。

---

### ❌ 错误 3：axios 响应拦截器不处理 401

```js
// 不要这样做
error => Promise.reject(error)
```

**后果**：token 过期后用户卡在损坏页面，无法自动恢复。

**正确做法**：参见第四节响应拦截器实现。

---

### ❌ 错误 4：多个 axios 实例各自定义拦截器

**后果**：改一处漏一处，401 处理逻辑不一致。

**正确做法**：只创建一个公共 `request` 实例，所有 API 文件共用。

---

## 十、快速接入清单

在新项目中接入此方案时，按以下顺序操作：

1. [ ] 安装依赖：`pinia` + `pinia-plugin-persistedstate`
2. [ ] 复制 `stores/user.js`，修改 `persist.key` 为项目专属名称
3. [ ] 复制 `utils/request.js`，修改业务成功 code 和 baseURL
4. [ ] 复制路由守卫逻辑到 `router/index.js`，按需配置 `meta.auth`
5. [ ] API 文件统一使用 `@/utils/request`
6. [ ] Login.vue 使用 `userStore.setToken()` + `fetchUserInfo()`
7. [ ] 登出逻辑统一调用 `userStore.logout()`
8. [ ] `main.js` 中注册 Pinia 持久化插件
9. [ ] 将 `injectRouter(router)` 放在 `createRouter` 之后、`app.mount` 之前
10. [ ] 在 `router/index.js` 中注册登录/注册/404 等独立路由

### main.js 注册示例

```js
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

const app = createApp(App)
app.use(pinia)
app.use(router)
app.mount('#app')
```
