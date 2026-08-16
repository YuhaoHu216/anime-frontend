# 元气蜜桃 · 小清新 UI 改版 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把全站从 Element Plus 默认「后台管理」蓝灰风改为「元气蜜桃 · 小清新」视觉风格。

**Architecture:** 分层改造——① 用 SCSS 设计 token 重写 `variables.scss`；② 新增 `theme.scss` 用 CSS 变量覆盖 Element Plus 主题色（让 el-button/el-input/el-dialog/el-table/el-pagination/el-tag 等自动变蜜桃）；③ 逐组件精修布局与卡片。全程只动样式，不改业务逻辑/API/路由。

**Tech Stack:** Vue 3 + Element Plus 2.14 + Sass 1.101 + Vite 5。无测试框架，验证用 `npm run build` + 浏览器目检。

**执行约定（重要）：**
- 本项目**不自动 commit**。每个 Task 末尾标注「提交点」，执行者把提交内容与建议提交信息列出给用户确认，用户同意后才提交。
- 提交信息格式：`YYYY-MM-DD` + 换行 + 提交信息（一个功能点一次提交）。
- 只改下列列出的文件，不碰无关文件。
- 验证方式：每个 Task 完成 `npm run build`（确保编译通过），再 `npm run dev` 用浏览器目检。

---

## Task 1: 设计 Token 与 Element Plus 主题覆盖

**Files:**
- 重写: `src/styles/variables.scss`
- 新增: `src/styles/theme.scss`
- 修改: `src/main.js`
- 修改: `src/styles/global.scss`

- [ ] **Step 1: 重写设计 token**

将 `src/styles/variables.scss` 整体替换为：

```scss
// ===== 元气蜜桃 · 小清新设计 token =====

// 主色
$color-primary: #ff8a5c;        // 蜜桃橙（主色）
$color-primary-light: #ffb37d;  // 渐变浅端
$color-coral: #ff8a80;          // 珊瑚（危险/连载中角标）
$color-mint: #5cbf95;           // 薄荷（成功）
$color-lemon: #e6a23c;          // 柠檬（警告）

// 背景
$bg-color: #fff6f1;             // 页面奶白
$bg-card: #ffffff;              // 卡片白
$bg-sidebar: #fff8f3;           // 侧边栏奶白
$bg-pill: #ffe8da;              // 浅底点缀（选中态）
$bg-pill-soft: #fff0e5;         // 更浅底（tag 底色）

// 文字
$text-primary: #5c4b55;         // 暖棕主文字
$text-secondary: #9a8477;       // 次级文字
$text-tertiary: #b79b8f;        // 弱化文字

// 边框
$border-color: #f5e6dc;

// 圆角
$radius-card: 14px;
$radius-base: 8px;
$radius-round: 999px;

// 阴影
$shadow-sm: 0 2px 12px rgba(0, 0, 0, 0.06);
$shadow-hover: 0 8px 20px rgba(0, 0, 0, 0.1);

// 主色渐变
$gradient-primary: linear-gradient(135deg, #ffb37d, #ff9a5c);

// 布局
$sidebar-width: 260px;
$sidebar-collapsed-width: 64px;
$header-height: 60px;
$mobile-breakpoint: 768px;
```

- [ ] **Step 2: 新增 Element Plus 主题覆盖**

新增 `src/styles/theme.scss`：

```scss
// Element Plus 主题变量覆盖（蜜桃调）
:root {
  --el-color-primary: #ff8a5c;
  --el-color-primary-light-3: #ffb083;
  --el-color-primary-light-5: #ffc4a1;
  --el-color-primary-light-7: #ffd9c2;
  --el-color-primary-light-8: #ffe5d6;
  --el-color-primary-light-9: #fff1e9;
  --el-color-primary-dark-2: #e6703f;

  --el-color-success: #5cbf95;
  --el-color-warning: #e6a23c;
  --el-color-danger: #ff8a80;
  --el-color-error: #ff8a80;

  --el-border-radius-base: 8px;
  --el-border-radius-small: 6px;
  --el-border-radius-round: 999px;
}
```

- [ ] **Step 3: 在 main.js 引入 theme.scss**

修改 `src/main.js`，在 `import 'element-plus/dist/index.css'` 之后、`import './styles/global.scss'` 之前插入一行：

```js
import 'element-plus/dist/index.css'
import './styles/theme.scss'
```

（`theme.scss` 必须在 element-plus CSS 之后引入，才能覆盖其变量。）

- [ ] **Step 4: 重写全局样式**

将 `src/styles/global.scss` 整体替换为：

```scss
@use './variables.scss' as *;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    'Noto Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: $text-primary;
  background-color: $bg-color;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

a { text-decoration: none; color: inherit; }
img { max-width: 100%; height: auto; }

// 滚动条美化
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-thumb { background: #ffd3ae; border-radius: 3px; }
::-webkit-scrollbar-track { background: transparent; }

// Element Plus 表格样式
.el-table {
  --el-table-border-color: #f5e6dc;
  --el-table-header-bg-color: #fff8f3;
}

// 页面通用容器
.page-container { padding: 20px; max-width: 1400px; margin: 0 auto; }

// 卡片网格通用样式
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }

// 页面标题
.page-title { font-size: 22px; font-weight: 600; margin-bottom: 20px; color: $text-primary; }
```

- [ ] **Step 5: 验证编译通过**

Run: `npm run build`
Expected: 构建成功，无 SCSS 编译错误。

- [ ] **Step 6: 提交点**

提交内容：`src/styles/variables.scss`、`src/styles/theme.scss`、`src/main.js`、`src/styles/global.scss`
建议提交信息：`2026-08-16\n设计 token 重构 + Element Plus 主题覆盖（蜜桃调）`
（列出给用户确认，不自动提交。）

---

## Task 2: 布局骨架改版（侧边栏 / Header / 背景）

**Files:**
- 修改: `src/components/layout/AppLayout.vue`
- 修改: `src/components/layout/AppSidebar.vue`
- 修改: `src/components/layout/AppHeader.vue`

- [ ] **Step 1: 改侧边栏与主内容背景**

修改 `src/components/layout/AppLayout.vue` 的 `<style>` 块，替换为：

```scss
.app-layout { height: 100vh; }

.aside-desktop {
  background: #fff8f3;
  border-right: 1px solid #f5e6dc;
  transition: width 0.3s;
  overflow: hidden;

  @media (max-width: 768px) { display: none; }
}

.main-container { flex-direction: column; }

.main-content {
  background: #fff6f1;
  overflow-y: auto;
  padding: 0;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
```

- [ ] **Step 2: 改侧边栏菜单配色**

修改 `src/components/layout/AppSidebar.vue`：

（a）`<el-menu>` 属性改为：

```html
background-color="#FFF8F3"
text-color="#9A8477"
active-text-color="#FF8A5C"
```

（b）`<style>` 块替换为：

```scss
.app-sidebar {
  height: 100%;
  border-right: none;

  &:not(.el-menu--collapse) { width: 260px; }

  :deep(.el-menu-item) {
    color: #9a8477;
    border-radius: 10px;

    &:hover {
      background: #fff0e5;
      color: #ff8a5c;
    }

    &.is-active {
      background: #ffe8da;
      color: #ff8a5c;
      font-weight: 600;
    }
  }
}

.menu-divider {
  margin: 8px 20px;
  border-color: #f5e6dc;
}
```

- [ ] **Step 3: 改 Header 配色**

修改 `src/components/layout/AppHeader.vue` 的 `<style>` 块，替换为：

```scss
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  background: #fff;
  border-bottom: 1px solid #f5e6dc;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.header-left { display: flex; align-items: center; gap: 12px; }

.menu-toggler {
  cursor: pointer;
  color: #9a8477;
  &:hover { color: #ff8a5c; }
}

.header-logo { display: flex; align-items: center; gap: 8px; }

.logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #ff8a5c;
  letter-spacing: 1px;
}

.header-right { display: flex; align-items: center; gap: 8px; }

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;

  &:hover { background: #fff0e5; }
}

.username {
  font-size: 14px;
  color: #5c4b55;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .username { display: none; }
}
```

- [ ] **Step 4: 验证编译通过**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 5: 提交点**

提交内容：`src/components/layout/AppLayout.vue`、`src/components/layout/AppSidebar.vue`、`src/components/layout/AppHeader.vue`
建议提交信息：`2026-08-16\n布局骨架改版：奶白侧边栏 + 蜜桃选中态 + Header 配色`
（列出给用户确认，不自动提交。）

---

## Task 3: 首页组件美化

**Files:**
- 修改: `src/components/home/WelcomeBanner.vue`
- 修改: `src/components/home/StatCards.vue`

- [ ] **Step 1: 欢迎横幅改蜜桃渐变**

修改 `src/components/home/WelcomeBanner.vue` 的 `<style>` 块，替换为：

```scss
.welcome-banner {
  background: linear-gradient(135deg, #ffe3c9 0%, #ffd8c0 100%);
  border-radius: 14px;
  padding: 28px 32px;
  border: 1px solid #f5d5c0;
}

.banner-content { display: flex; flex-direction: column; gap: 8px; }
.greeting-row { display: flex; align-items: center; gap: 12px; }

.greeting-icon { color: #ff8a5c; flex-shrink: 0; }

.greeting-text {
  font-size: 22px;
  font-weight: 600;
  color: #5c4b55;
  margin: 0;
}

.subtitle {
  font-size: 15px;
  color: #8a7266;
  margin: 0;
  padding-left: 40px;
}

@media (max-width: 768px) {
  .welcome-banner { padding: 20px 16px; }
  .greeting-text { font-size: 18px; }
  .subtitle { font-size: 14px; padding-left: 0; }
}
```

- [ ] **Step 2: 统计卡改蜜桃系四色**

修改 `src/components/home/StatCards.vue`：

（a）`<script setup>` 中 `cards` 数组里 4 项的 `bgColor` / `iconColor` 改为：

| 项 | bgColor | iconColor |
|---|---|---|
| 累计追番动漫 | `#ffe8da` | `#ff9a5c` |
| 累计观看集数 | `#e3f5ec` | `#5cbf95` |
| 本月观看集数 | `#fff3d6` | `#e6a23c` |
| 连续追番天数 | `#ffe4e0` | `#ff8a80` |

（b）`<style>` 块中 `.stat-value` 的 `color: #303133;` 改为 `color: #5c4b55;`，`.stat-label` 的 `color: #909399;` 改为 `color: #b79b8f;`。

- [ ] **Step 3: 验证编译通过**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 4: 提交点**

提交内容：`src/components/home/WelcomeBanner.vue`、`src/components/home/StatCards.vue`
建议提交信息：`2026-08-16\n首页组件美化：蜜桃渐变横幅 + 统计卡四色`
（列出给用户确认，不自动提交。）

---

## Task 4: 卡片组件美化

**Files:**
- 修改: `src/components/anime/AnimeCard.vue`
- 修改: `src/components/collection/CollectionCard.vue`

- [ ] **Step 1: 动漫卡片改版**

修改 `src/components/anime/AnimeCard.vue` 的 `<style>` 块，替换为：

```scss
.anime-card {
  background: #fff;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
  }
}

.card-cover {
  position: relative;
  aspect-ratio: 7/10;
  overflow: hidden;
  background: #f0f0f0;

  img { width: 100%; height: 100%; object-fit: cover; }
}

.card-status {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  color: #fff;
}

.status-airing { background: #ff8a80; }
.status-finished { background: #9a8477; }
.status-upcoming { background: #e6a23c; }

.card-info { padding: 12px; }

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #5c4b55;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-subtitle {
  font-size: 12px;
  color: #b79b8f;
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font-size: 13px;
  color: #9a8477;
}

.card-score {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #ffb37d;
}

.card-tags {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  flex-wrap: wrap;

  :deep(.el-tag) {
    background: #fff0e5;
    color: #ff8a5c;
    border-color: #ffe0c9;
  }
}
```

- [ ] **Step 2: 收藏卡片统一风格**

修改 `src/components/collection/CollectionCard.vue` 的 `<style>` 块，替换为：

```scss
.collection-card {
  background: #fff;
  border-radius: 14px;
  padding: 20px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;
  display: flex;
  justify-content: space-between;
  align-items: center;
  &:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1); }
}
.card-name { font-size: 17px; font-weight: 600; color: #5c4b55; }
.card-desc { font-size: 13px; color: #b79b8f; margin-top: 4px; }
.card-meta { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 13px; color: #9a8477; }
.card-actions { display: flex; gap: 4px; }
```

- [ ] **Step 3: 验证编译通过**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 4: 提交点**

提交内容：`src/components/anime/AnimeCard.vue`、`src/components/collection/CollectionCard.vue`
建议提交信息：`2026-08-16\n卡片组件美化：动漫/收藏卡片统一蜜桃风`
（列出给用户确认，不自动提交。）

---

## Task 5: 公共组件点缀

**Files:**
- 修改: `src/components/common/EmptyState.vue`
- 验证: `src/components/common/Pagination.vue`（无需改代码，靠 theme 覆盖生效）

- [ ] **Step 1: 空态组件改蜜桃点缀**

修改 `src/components/common/EmptyState.vue`：

（a）template 中 `<el-icon :size="48" color="#dcdfe6">` 的 `color` 改为 `color="#ffd3ae"`。

（b）`<style>` 块中 `.empty-state` 的 `color: #909399;` 改为 `color: #9a8477;`。

- [ ] **Step 2: 验证编译通过**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 3: 提交点**

提交内容：`src/components/common/EmptyState.vue`
建议提交信息：`2026-08-16\n公共组件点缀：空态改蜜桃配色`
（列出给用户确认，不自动提交。）

---

## Task 6: 全局细节检查与收尾

**Files:**
- 修改: `.gitignore`（新增 `.superpowers/`）
- 检查: 全站残留默认色

- [ ] **Step 1: 检查残留默认色**

Run: `grep -rn "409eff\|304156\|f5f7fa\|ebeef5\|dcdfe6" src/ --include=*.vue --include=*.scss`
Expected: 无匹配（或仅剩注释/无视觉影响的残留）。若有匹配，逐处确认是否需要改，已覆盖的默认色可忽略。

- [ ] **Step 2: 检查是否残留默认主色文本**

Run: `grep -rn "#303133\|#909399\|#606266\|#c0c4cc" src/components src/views --include=*.vue`
Expected: 关注卡片/布局/首页相关文件是否仍有大块默认灰蓝。视图页（表单/表格）内的零星灰色文字可保留，不影响整体风格。

- [ ] **Step 3: 移动端目检**

Run: `npm run dev`
浏览器（窗口缩到 < 768px）检查：侧边栏抽屉、首页卡片网格 2 列、统计卡 2 列，无塌陷、无横向滚动。

- [ ] **Step 4: .gitignore 加 .superpowers**

在 `.gitignore` 末尾追加一行：

```
.superpowers/
```

- [ ] **Step 5: 停掉视觉伴侣服务器**

Run: `scripts/stop-server.sh`（brainstorm 服务器，位于 `.superpowers/brainstorm/4623-1786888520/`），或等其 30 分钟自动退出。

- [ ] **Step 6: 提交点**

提交内容：`.gitignore`
建议提交信息：`2026-08-16\n.gitignore 忽略 .superpowers 临时目录`
（列出给用户确认，不自动提交。）

---

## 自审结论

- **Spec 覆盖**：设计文档的 6 个板块均有对应 Task（token/主题覆盖→Task1，布局→Task2，首页→Task3，卡片→Task4，公共组件→Task5，范围与细节→Task6）。无遗漏。
- **占位符扫描**：无 TBD/TODO，所有代码块均为完整可执行内容。
- **一致性**：主色 `#ff8a5c`、渐变 `#ffb37d→#ff9a5c`、奶白 `#fff6f1`、暖棕文字 `#5c4b55` 在全计划中一致使用；Element Plus 覆盖的 `--el-color-primary` 与 token `$color-primary` 值一致。
