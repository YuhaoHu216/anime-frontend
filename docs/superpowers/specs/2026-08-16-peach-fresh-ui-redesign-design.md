# 元气蜜桃 · 小清新 UI 改版设计

日期：2026-08-16

## 背景与目标

当前前端是 Element Plus 默认的「后台管理」风格：蓝色主色 `#409eff`、灰色背景 `#f5f7fa`、深蓝侧边栏 `#304156`、系统字体，组件多为标准白卡 + 灰边框。

目标：将全站改为**二次元动漫「小清新」风格**，并美化现有组件，营造轻盈、治愈、元气满满的氛围。

## 已确认的设计决策

| 决策项 | 结论 |
|---|---|
| 配色基调 | 元气蜜桃（蜜桃橙 × 珊瑚 × 奶白） |
| 字体 | 只用系统字体（不引入 web 字体） |
| 侧边栏 | 奶白浅色 + 蜜桃选中态 |
| 组件风格 | 轻盈清新（圆角 14px、灰轻阴影、小圆角标签） |
| 范围 | 全站统一改版 |

## 设计 Token

落地到 `src/styles/variables.scss`。

| Token | 值 | 用途 |
|---|---|---|
| `$color-primary` | `#FF8A5C` | 主色（按钮/链接/高亮，保证白字对比度） |
| `$color-primary-2` | `#FFB37D` | 渐变浅端 / 图标 |
| `$color-coral` | `#FF8A80` | 珊瑚（危险/连载中角标） |
| `$color-mint` | `#5CBF95` | 薄荷（成功） |
| `$color-lemon` | `#E6A23C` | 柠檬（警告） |
| `$bg-color` | `#FFF6F1` | 页面背景（奶白） |
| `$bg-card` | `#FFFFFF` | 卡片背景 |
| `$bg-sidebar` | `#FFF8F3` | 侧边栏背景 |
| `$text-primary` | `#5C4B55` | 主文字（暖棕） |
| `$text-secondary` | `#9A8477` | 次级文字 |
| `$text-tertiary` | `#B79B8F` | 弱化文字 |
| `$border-color` | `#F5E6DC` | 边框/分隔线 |
| `$bg-pill` | `#FFE8DA` / `#FFF0E5` | 浅底点缀（选中态/tag 底色） |

**圆角 / 阴影：**

- 卡片：`14px`
- 按钮 / 标签：`8px`
- 胶囊：`999px`
- 阴影：`0 2px 12px rgba(0,0,0,.06)`；hover `0 8px 20px rgba(0,0,0,.10)`

**主色渐变：** `linear-gradient(135deg, #FFB37D, #FF9A5C)`

## 布局骨架

| 区域 | 现状 | 改后 |
|---|---|---|
| 侧边栏 | 深蓝 `#304156` | 奶白 `#FFF8F3`，选中项 = 蜜桃浅底 pill + 蜜桃字，右侧柔细分隔线 |
| 顶部 Header | 白底 + 蓝色 logo | 白底 + 蜜桃 logo，柔细分隔线 |
| 主内容背景 | 灰 `#f5f7fa` | 奶白 `#FFF6F1` |

## Element Plus 主题覆盖

新增 `src/styles/theme.scss`，在 `main.js` 引入 `element-plus/dist/index.css` 之后、`global.scss` 之前引入，用 CSS 变量覆盖主题，让按钮/输入框/弹窗/表格/分页/下拉/消息提示等**自动**跟随蜜桃调。

```scss
:root {
  --el-color-primary: #FF8A5C;
  --el-color-primary-light-3: #FFB083;
  --el-color-primary-light-5: #FFC4A1;
  --el-color-primary-light-7: #FFD9C2;
  --el-color-primary-light-8: #FFE5D6;
  --el-color-primary-light-9: #FFF1E9;
  --el-color-primary-dark-2: #E6703F;
  --el-color-success: #5CBF95;
  --el-color-warning: #E6A23C;
  --el-color-danger: #FF8A80;
  --el-color-error: #FF8A80;
  --el-border-radius-base: 8px;
  --el-border-radius-small: 6px;
  --el-border-radius-round: 999px;
}
```

## 组件美化清单

| 文件 | 改动 |
|---|---|
| `src/styles/variables.scss` | 重写设计 token（上表） |
| `src/styles/global.scss` | 背景改奶白、字体保系统、滚动条/通用容器/卡片网格配色 |
| `src/styles/theme.scss` | 新增，Element Plus CSS 变量覆盖 |
| `src/main.js` | 引入 `theme.scss` |
| `src/components/layout/AppLayout.vue` | 侧边栏背景深蓝→奶白，主内容背景→奶白 |
| `src/components/layout/AppSidebar.vue` | el-menu 背景/文字/选中态改蜜桃配色 |
| `src/components/layout/AppHeader.vue` | header 白底、logo 蜜桃、hover 改蜜桃浅底 |
| `src/components/home/WelcomeBanner.vue` | 淡蓝渐变→蜜桃渐变横幅 |
| `src/components/home/StatCards.vue` | 4 张卡 icon 底色改蜜桃/薄荷/柠檬/珊瑚四色柔底 |
| `src/components/anime/AnimeCard.vue` | 圆角 14px、轻阴影、评分改蜜桃、tag 改蜜桃浅底 |
| `src/components/collection/CollectionCard.vue` | 与 AnimeCard 统一卡片风格 |
| `src/components/common/Pagination.vue` | 蜜桃点缀 |
| `src/components/common/EmptyState.vue` | 蜜桃点缀 |

其余表单/表格/详情页（`AnimeForm`、`AnimeDetail`、`CollectionDetail`、`WatchDashboard`、`WatchCalendar`、`Profile`、`Login`、`Register` 等）主要依赖 Element Plus 主题色自动跟随，仅对局部间距/配色做微调，不逐个重写。

## 范围与非目标

**范围：**

1. 全站设计 token 重构 + Element Plus 主题覆盖
2. 布局骨架（侧边栏/Header/背景）改版
3. 首页组件 + 卡片类组件精修
4. 公共组件（分页/空态）点缀

**非目标（YAGNI）：**

- 不引入暗色模式
- 不引入 web 字体资源
- 不重构业务逻辑、不改 API、不改路由结构
- 不新增动画库（CSS 过渡已足够，避免改动无关文件）

## 验收标准

1. 全站视觉统一为「元气蜜桃 · 小清新」：奶白背景、蜜桃主色、14px 圆角、柔和阴影
2. Element Plus 按钮/输入框/弹窗/表格/消息提示均显示为蜜桃调，无残留默认蓝
3. 侧边栏为奶白浅色 + 蜜桃选中态，无深蓝残留
4. 首页（横幅/统计卡/动漫卡片）观感与设计 mockup 一致
5. 移动端（`max-width: 768px`）样式不塌陷
6. 无业务逻辑改动、无无关文件改动
