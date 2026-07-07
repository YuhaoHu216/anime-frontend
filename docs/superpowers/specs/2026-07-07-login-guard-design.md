# 未登录用户首页访问 & LoginGuard 组件

**日期**: 2026-07-07
**状态**: 已确认

## 背景

当前路由守卫对需要认证的页面直接重定向到 `/login`，未登录用户无法看到这些页面的结构。需求改为：未登录用户可以进入所有页面，但对于需要认证的页面，在内容区域显示登录提示而非实际内容。

## 需求

1. 未登录用户可以进入首页和动漫浏览页，正常浏览动漫
2. 侧边栏所有普通用户菜单项可见
3. 点击需要认证的菜单项时进入对应页面，但内容区显示"请登录"提示
4. 登录提示上有登录按钮，点击跳转 `/login?redirect=<当前路径>`
5. 登录后自动恢复完整内容

## 设计

### 新建 `LoginGuard.vue` 组件

**路径**: `src/components/common/LoginGuard.vue`

- 读取 `useUserStore().isLoggedIn`
- 已登录 → 渲染 `<slot />` 透传子内容
- 未登录 → 渲染居中的登录提示卡片：
  - 图标（UserFilled）
  - 文案"请登录后查看此内容"
  - "去登录"按钮 → `router.push('/login?redirect=' + route.fullPath)`

### 修改路由守卫

**路径**: `src/router/index.js`

- 移除 `beforeEach` 中对 `to.meta.auth` 的 `next('/login')` 跳转
- 保留 admin 角色校验
- 保留已登录用户访问登录/注册页的重定向

### 页面改动

以下页面用 `<LoginGuard>` 包裹模板根元素：

| 文件 | 路由 |
|------|------|
| `views/anime/AnimeAdd.vue` | `/anime/submit` |
| `views/anime/AnimeEdit.vue` | `/anime/:id/edit` |
| `views/collection/CollectionList.vue` | `/collections` |
| `views/collection/CollectionDetail.vue` | `/collections/:id` |
| `views/watch/WatchDashboard.vue` | `/watch` |
| `views/watch/WatchCalendar.vue` | `/watch/calendar` |
| `views/Profile.vue` | `/profile` |

### 不受影响的页面

- `Home.vue`、`AnimeList.vue`、`AnimeDetail.vue` — 本身不需要认证
- `AnimeList.vue` 中"提交动漫"按钮已有 `v-if="userStore.isLoggedIn"` 守卫
- `AppHeader.vue` — 已有登录/未登录两套 UI
- `AppSidebar.vue` — 所有菜单项始终可见

## 登录流程

```
未登录用户点击"我的收藏" 
  → 进入 /collections 页面 
  → LoginGuard 检测未登录，显示提示卡片 
  → 点击"去登录" 
  → 跳转 /login?redirect=/collections 
  → 登录成功 
  → router.push('/collections') 
  → LoginGuard 检测已登录，显示收藏内容
```
