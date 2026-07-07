# LoginGuard 未登录门控实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建 LoginGuard 组件，让未登录用户可以访问所有页面，认证页面内容区显示登录提示而非跳转登录页。

**Architecture:** 新建 `LoginGuard.vue` 组件，通过 `<slot>` + `v-if` 控制内容渲染：已登录透传子内容，未登录显示登录提示卡片。修改路由守卫去除 auth 路由的强制跳转。7 个认证页面用 `<LoginGuard>` 包裹模板根元素。

**Tech Stack:** Vue 3 + Element Plus + Pinia + Vue Router

---

### Task 1: 创建 LoginGuard 组件

**Files:**
- Create: `src/components/common/LoginGuard.vue`

- [ ] **Step 1: 编写 LoginGuard.vue 组件**

```vue
<template>
  <div v-if="userStore.isLoggedIn">
    <slot />
  </div>
  <div v-else class="login-guard">
    <div class="login-guard-card">
      <el-icon :size="64" color="#c0c4cc"><UserFilled /></el-icon>
      <p class="login-guard-text">请登录后查看此内容</p>
      <el-button type="primary" size="large" @click="handleLogin">去登录</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

function handleLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}
</script>

<style lang="scss" scoped>
.login-guard {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 20px;
}

.login-guard-card {
  text-align: center;
  background: #fff;
  border-radius: 12px;
  padding: 48px 64px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.login-guard-text {
  margin: 16px 0 24px;
  font-size: 16px;
  color: #909399;
}
</style>
```

- [ ] **Step 2: 确认文件已创建**

检查 `src/components/common/LoginGuard.vue` 存在。

- [ ] **Step 3: 提交**

```bash
git add src/components/common/LoginGuard.vue
git commit -m "feat: 新增 LoginGuard 未登录门控组件"
```

---

### Task 2: 修改路由守卫

**Files:**
- Modify: `src/router/index.js:56-60`

- [ ] **Step 1: 移除 auth 路由的强制登录跳转**

将 `src/router/index.js` 中第 56-60 行：

```js
  // 需要认证
  if (to.meta.auth) {
    const userStore = useUserStore()
    if (!userStore.token) {
      ElMessage.warning('请先登录')
      return next({ path: '/login', query: { redirect: to.fullPath } })
    }
```

修改为：

```js
  // 需要认证
  if (to.meta.auth) {
    const userStore = useUserStore()
    // 有 token 但无 userInfo，先获取用户信息
    if (userStore.token && !userStore.userInfo) {
```

保持后续的 `fetchUserInfo` 和 admin 角色校验逻辑不变。

完整修改后的 `beforeEach` 守卫：

```js
router.beforeEach(async (to, from, next) => {
  // 设置页面标题
  document.title = to.meta.title ? `${to.meta.title} - 动漫追番` : '动漫追番'

  // 需要认证
  if (to.meta.auth) {
    const userStore = useUserStore()

    // 有 token 但无 userInfo，先获取用户信息
    if (userStore.token && !userStore.userInfo) {
      try {
        await userStore.fetchUserInfo()
      } catch {
        userStore.logout()
        return next()
      }
    }

    // 需要管理员角色
    if (to.meta.role === 'admin' && userStore.userInfo?.role !== 'admin') {
      ElMessage.error('无权访问')
      return next({ path: '/home' })
    }
  }

  // 已登录用户访问登录/注册页 → 跳首页
  if ((to.name === 'Login' || to.name === 'Register') && useUserStore().token) {
    return next({ path: '/home' })
  }

  next()
})
```

- [ ] **Step 2: 提交**

```bash
git add src/router/index.js
git commit -m "feat: 路由守卫移除auth页面强制跳转，改为页面内LoginGuard控制"
```

---

### Task 3: 包裹认证页面

**Files:**
- Modify: `src/views/anime/AnimeAdd.vue`
- Modify: `src/views/anime/AnimeEdit.vue`
- Modify: `src/views/collection/CollectionList.vue`
- Modify: `src/views/collection/CollectionDetail.vue`
- Modify: `src/views/watch/WatchDashboard.vue`
- Modify: `src/views/watch/WatchCalendar.vue`
- Modify: `src/views/Profile.vue`

每个页面的改动模式相同：在模板最外层用 `<LoginGuard>` 包裹原有内容。

- [ ] **Step 1: 包裹 AnimeAdd.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板改为：
```vue
<template>
  <LoginGuard>
    <div class="page-container">
      <h1 class="page-title">提交动漫</h1>
      <AnimeForm :submit-text="'提交审核'" :on-submit="handleSubmit" />
    </div>
  </LoginGuard>
</template>
```

- [ ] **Step 2: 包裹 AnimeEdit.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板改为：
```vue
<template>
  <LoginGuard>
    <div class="page-container">
      <h1 class="page-title">编辑动漫</h1>
      <div v-if="loading" v-loading="loading" style="min-height:300px" />
      <AnimeForm
        v-else-if="anime"
        :initial-values="anime"
        :is-edit="true"
        submit-text="保存修改"
        :on-submit="handleSubmit"
      />
      <el-empty v-else description="动漫不存在" />
    </div>
  </LoginGuard>
</template>
```

- [ ] **Step 3: 包裹 CollectionList.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板最外层包裹 `<LoginGuard>`（原有内容不变）：
```vue
<template>
  <LoginGuard>
    <div class="page-container">
      <!-- 原有内容不变 -->
    </div>
  </LoginGuard>
</template>
```

- [ ] **Step 4: 包裹 CollectionDetail.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板最外层包裹 `<LoginGuard>`。

- [ ] **Step 5: 包裹 WatchDashboard.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板最外层包裹 `<LoginGuard>`。

- [ ] **Step 6: 包裹 WatchCalendar.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板最外层包裹 `<LoginGuard>`。

- [ ] **Step 7: 包裹 Profile.vue**

在 `<script setup>` 中添加 import：
```js
import LoginGuard from '@/components/common/LoginGuard.vue'
```

模板最外层包裹 `<LoginGuard>`。

- [ ] **Step 8: 验证项目可正常构建**

```bash
npm run build
```

确认无编译错误。

- [ ] **Step 9: 提交**

```bash
git add src/views/
git commit -m "feat: 认证页面添加 LoginGuard 未登录门控"
```
