# 首页统计 API 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增后端统计 API（`/watch/stats` + `/watch/logs/recent`），替代前端"拉全量+客户端聚合"方案

**Architecture:** 后端新增 2 个 REST 接口，SQL 层面完成聚合计算；前端 Home.vue 发起 2 个并行请求替代原来的单次全量拉取

**Tech Stack:** Java Spring Boot + MyBatis（后端），Vue 3 + Element Plus（前端）

**Spec:** `docs/superpowers/specs/2026-07-11-homepage-stats-api-design.md`

---

## 文件结构

```
后端 (D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\)
├── pojo/dto/WatchStatsDTO.java          [新增] 统计接口返回 DTO
├── mapper/WatchLogMapper.java            [修改] 新增 6 个 Mapper 方法
├── service/WatchLogService.java          [修改] 新增 2 个方法声明
├── service/impl/WatchLogServiceImpl.java [修改] 新增 2 个方法实现
└── controller/WatchLogController.java    [修改] 新增 2 个接口 + 删 TODO

前端 (d:\Code\fullstack\anime\anime-frontend\src\)
├── api/watch.js          [修改] 更新 getWatchStats + 新增 getRecentLogs
├── utils/date.js         [修改] buildHeatmapData 参数调整 + 废弃标记
└── views/Home.vue        [修改] 使用新 API 替代全量拉取
```

---

### Task 1: 创建 WatchStatsDTO

**Files:**
- Create: `D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\pojo\dto\WatchStatsDTO.java`

- [ ] **Step 1: 创建 DTO 文件**

```java
package top.huyuhao.anime.pojo.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * 追番统计数据 —— 首页 Dashboard 统计卡片 + 热力图数据
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class WatchStatsDTO {

    /** 累计追番去重动漫数 */
    private Integer totalAnime;

    /** 累计观看总集数 */
    private Integer totalEpisodes;

    /** 当前自然月观看集数 */
    private Integer monthEpisodes;

    /** 连续追番天数 */
    private Integer streakDays;

    /** 每日集数统计（热力图数据源） */
    private List<DailyStats> dailyStats;

    /**
     * 单日集数统计
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyStats {
        private String date;
        private Integer count;
    }
}
```

- [ ] **Step 2: 验证编译**

```bash
cd D:/Code/fullstack/anime/anime-backend && mvn compile -q
```

Expected: BUILD SUCCESS

---

### Task 2: 新增 Mapper 查询方法

**Files:**
- Modify: `D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\mapper\WatchLogMapper.java:56`（在 `getTotalEpisodes` 方法之后追加）

- [ ] **Step 1: 在 WatchLogMapper 接口中追加以下 6 个方法**

在文件末尾 `}` 之前追加：

```java
    // ============ 首页统计专用 ============

    /** 累计追番去重动漫数 */
    @Select("select count(distinct anime_id) from watch_log where user_id = #{userId}")
    Integer countDistinctAnime(@Param("userId") Integer userId);

    /** 累计总集数 */
    @Select("select coalesce(sum(ep_count), 0) from watch_log where user_id = #{userId}")
    Integer sumEpisodes(@Param("userId") Integer userId);

    /** 当月集数 */
    @Select("select coalesce(sum(ep_count), 0) from watch_log " +
            "where user_id = #{userId} and watch_date between #{startDate} and #{endDate}")
    Integer sumMonthEpisodes(@Param("userId") Integer userId,
                             @Param("startDate") LocalDate startDate,
                             @Param("endDate") LocalDate endDate);

    /** 用户所有追番日期（降序，用于计算连续天数） */
    @Select("select distinct watch_date from watch_log " +
            "where user_id = #{userId} order by watch_date desc")
    List<LocalDate> getDistinctWatchDates(@Param("userId") Integer userId);

    /** 每日集数统计（热力图数据源） */
    @Select("select date_format(watch_date, '%Y-%m-%d') as `date`, sum(ep_count) as `count` " +
            "from watch_log " +
            "where user_id = #{userId} and watch_date between #{startDate} and #{endDate} " +
            "group by watch_date order by watch_date")
    List<java.util.Map<String, Object>> getDailyStats(@Param("userId") Integer userId,
                                                       @Param("startDate") LocalDate startDate,
                                                       @Param("endDate") LocalDate endDate);

    /** 最近N条追番记录（含动漫名称和封面） */
    @Select("select wl.*, a.name_cn as anime_name_cn, a.cover_url as anime_cover_url " +
            "from watch_log wl inner join anime a on wl.anime_id = a.id " +
            "where wl.user_id = #{userId} " +
            "order by wl.watch_date desc, wl.created_at desc " +
            "limit #{limit}")
    @Results({
            @Result(property = "userId", column = "user_id"),
            @Result(property = "animeId", column = "anime_id"),
            @Result(property = "watchDate", column = "watch_date"),
            @Result(property = "epStart", column = "ep_start"),
            @Result(property = "epEnd", column = "ep_end"),
            @Result(property = "epCount", column = "ep_count"),
            @Result(property = "createdAt", column = "created_at"),
            @Result(property = "animeNameCn", column = "anime_name_cn"),
            @Result(property = "animeCoverUrl", column = "anime_cover_url")
    })
    List<WatchLog> getRecentLogs(@Param("userId") Integer userId, @Param("limit") Integer limit);
```

注意：需要确保文件顶部有 `import java.util.*` 或 `import java.util.List` + `import java.util.Map` 已存在。现有文件已有 `import java.util.List` 和 `import java.time.LocalDate`。

- [ ] **Step 2: 验证编译**

```bash
cd D:/Code/fullstack/anime/anime-backend && mvn compile -q
```

Expected: BUILD SUCCESS

---

### Task 3: 新增 Service 接口方法声明

**Files:**
- Modify: `D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\service\WatchLogService.java:23`（在 `getCalendar` 声明之后追加）

- [ ] **Step 1: 在 WatchLogService 接口中追加方法声明**

在 `getCalendar` 方法声明后、`}` 之前追加：

```java
    /**
     * 获取首页统计数据（统计卡片 + 热力图）
     */
    WatchStatsDTO getStats(Integer userId, LocalDate dailyStartDate, LocalDate dailyEndDate);

    /**
     * 获取最近N条追番记录
     */
    List<WatchLog> getRecentLogs(Integer userId, Integer limit);
```

同时需要在文件顶部添加 import：

```java
import top.huyuhao.anime.pojo.dto.WatchStatsDTO;
```

- [ ] **Step 2: 验证编译**

```bash
cd D:/Code/fullstack/anime/anime-backend && mvn compile -q
```

Expected: BUILD SUCCESS

---

### Task 4: 实现 Service 方法

**Files:**
- Modify: `D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\service\impl\WatchLogServiceImpl.java:76`（在 `getCalendar` 方法之后追加）

- [ ] **Step 1: 在 WatchLogServiceImpl 中追加 `getStats` 和 `getRecentLogs` 方法实现**

在 `getCalendar` 方法之后、`addToDefaultCollection` 私有方法之前追加：

```java
    @Override
    public WatchStatsDTO getStats(Integer userId, LocalDate dailyStartDate, LocalDate dailyEndDate) {
        WatchStatsDTO dto = new WatchStatsDTO();

        // 统计卡片
        dto.setTotalAnime(watchLogMapper.countDistinctAnime(userId));
        dto.setTotalEpisodes(watchLogMapper.sumEpisodes(userId));

        LocalDate now = LocalDate.now();
        LocalDate monthStart = now.withDayOfMonth(1);
        dto.setMonthEpisodes(watchLogMapper.sumMonthEpisodes(userId, monthStart, now));

        // 连续天数
        List<LocalDate> distinctDates = watchLogMapper.getDistinctWatchDates(userId);
        dto.setStreakDays(calcStreakDays(distinctDates, now));

        // 每日集数（热力图）
        List<Map<String, Object>> rawDaily = watchLogMapper.getDailyStats(userId, dailyStartDate, dailyEndDate);
        List<WatchStatsDTO.DailyStats> dailyStats = new java.util.ArrayList<>();
        if (rawDaily != null) {
            for (Map<String, Object> row : rawDaily) {
                WatchStatsDTO.DailyStats ds = new WatchStatsDTO.DailyStats();
                ds.setDate((String) row.get("date"));
                ds.setCount(((Number) row.get("count")).intValue());
                dailyStats.add(ds);
            }
        }
        dto.setDailyStats(dailyStats);

        return dto;
    }

    @Override
    public List<WatchLog> getRecentLogs(Integer userId, Integer limit) {
        return watchLogMapper.getRecentLogs(userId, limit);
    }

    /**
     * 计算连续追番天数：从今天开始向前数，遇到中断即停止。
     * 如果今天没有记录，则从昨天开始算。
     */
    private int calcStreakDays(List<LocalDate> distinctDates, LocalDate today) {
        if (distinctDates == null || distinctDates.isEmpty()) return 0;
        java.util.Set<LocalDate> dateSet = new java.util.HashSet<>(distinctDates);
        int streak = 0;
        LocalDate cursor = dateSet.contains(today) ? today : today.minusDays(1);
        while (dateSet.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }
```

同时需要在文件顶部添加 import：

```java
import top.huyuhao.anime.pojo.dto.WatchStatsDTO;
import java.util.Map;
```

- [ ] **Step 2: 验证编译**

```bash
cd D:/Code/fullstack/anime/anime-backend && mvn compile -q
```

Expected: BUILD SUCCESS

---

### Task 5: 新增 Controller 接口

**Files:**
- Modify: `D:\Code\fullstack\anime\anime-backend\src\main\java\top\huyuhao\anime\controller\WatchLogController.java:80`（替换 TODO 注释，新增两个接口）

- [ ] **Step 1: 替换 TODO 注释 + 新增两个接口方法**

将第 80 行的 `// todo 后续添加按月份，按年的数据统计` 替换为以下两个接口方法：

```java
    @GetMapping("/stats")
    @Operation(summary = "获取追番统计数据", description = "返回统计卡片数据+每日集数（热力图）；用户身份从 JWT 获取")
    public Result getStats(@Parameter(description = "每日统计起始日期（yyyy-MM-dd），默认当年1月1日")
                           @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate startDate,
                           @Parameter(description = "每日统计结束日期（yyyy-MM-dd），默认今天")
                           @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate endDate) {
        Integer userId = UserContext.getUserId();
        if (startDate == null) startDate = LocalDate.of(LocalDate.now().getYear(), 1, 1);
        if (endDate == null) endDate = LocalDate.now();
        WatchStatsDTO stats = watchLogService.getStats(userId, startDate, endDate);
        return Result.success(stats);
    }

    @GetMapping("/logs/recent")
    @Operation(summary = "获取最近追番记录", description = "用户身份从 JWT 获取，默认返回最近5条")
    public Result getRecentLogs(@Parameter(description = "返回条数") @RequestParam(defaultValue = "5") Integer limit) {
        Integer userId = UserContext.getUserId();
        List<WatchLog> logs = watchLogService.getRecentLogs(userId, limit);
        return Result.success(logs);
    }
```

同时需要在文件顶部添加 import：

```java
import top.huyuhao.anime.pojo.dto.WatchStatsDTO;
```

- [ ] **Step 2: 验证编译**

```bash
cd D:/Code/fullstack/anime/anime-backend && mvn compile -q
```

Expected: BUILD SUCCESS

---

### Task 6: 更新前端 API 层

**Files:**
- Modify: `d:\Code\fullstack\anime\anime-frontend\src\api\watch.js:27-37`（更新 `getWatchStats` 注释和实现，追加 `getRecentLogs`）

- [ ] **Step 1: 替换 `getWatchStats` 注释块并追加 `getRecentLogs`**

将第 27-37 行（`getWatchStats` 的注释和函数定义）替换：

```js
/**
 * 获取追番统计数据（统计卡片 + 每日集数热力图数据）
 * @param {string} startDate - 起始日期 yyyy-MM-dd
 * @param {string} endDate   - 结束日期 yyyy-MM-dd
 * @returns  { totalAnime, totalEpisodes, monthEpisodes, streakDays, dailyStats }
 */
export function getWatchStats(startDate, endDate) {
  return request.get('/watch/stats', { params: { startDate, endDate } })
}

/**
 * 获取最近 N 条追番记录（含动漫名称）
 * @param {number} limit - 返回条数，默认 5
 */
export function getRecentLogs(limit = 5) {
  return request.get('/watch/logs/recent', { params: { limit } })
}
```

- [ ] **Step 2: 检查文件末尾无语法错误**

确保没有残留的旧代码或多余的 export。

---

### Task 7: 简化 date.js 工具函数

**Files:**
- Modify: `d:\Code\fullstack\anime\anime-frontend\src\utils\date.js`（`buildHeatmapData` 参数调整 + 废弃标记）

- [ ] **Step 1: 修改 `buildHeatmapData` 签名，适配新数据格式**

将第 94 行函数的第二个参数从 `dailyCountMap`（Map）改为 `dailyStats`（数组），内部构建 Map 的逻辑不变：

修改第 94 行：

```js
export function buildHeatmapData(dailyStats, year) {
```

修改函数体内第 54-57 行（原来的 dailyCountMap 构建逻辑），改为从 dailyStats 数组构建 Map：

在 `buildHeatmapData` 函数体内，`const now = new Date()` 之前插入以下代码来构建 Map：

```js
  // 从 dailyStats 数组构建 date -> count 映射
  const dailyCountMap = new Map()
  if (dailyStats && dailyStats.length > 0) {
    for (const item of dailyStats) {
      dailyCountMap.set(item.date, item.count || 0)
    }
  }
```

同时删除原函数参数位置的 `dailyCountMap` 相关逻辑——原有的从 Map 参数直接使用的逻辑不变，只需确保在函数开头构建了 `dailyCountMap`。

- [ ] **Step 2: 标记 `getStats` 和 `getRecentLogs` 为废弃**

在 `getStats` 函数（第 160 行）上方添加 JSDoc `@deprecated` 标记：

在 `getStats` 的 JSDoc 注释块中追加一行：

```js
 * @deprecated 后端已提供 GET /watch/stats 接口，首页不再使用此函数
```

在 `getRecentLogs` 函数（第 217 行）上方添加 JSDoc `@deprecated` 标记：

```js
 * @deprecated 后端已提供 GET /watch/logs/recent 接口，首页不再使用此函数
```

---

### Task 8: 更新 Home.vue 数据流

**Files:**
- Modify: `d:\Code\fullstack\anime\anime-frontend\src\views\Home.vue`（script 部分重写数据获取逻辑）

- [ ] **Step 1: 修改 script setup 中的 import 和响应式数据**

将第 33-34 行的 import 替换：

```js
import { getWatchStats, getRecentLogs } from '@/api/watch'
```

将第 35-40 行的 import 中移除 `getStats` 和 `getRecentLogs`：

```js
import {
  getYearDateRange,
  buildHeatmapData,
  getTodayStats,
} from '@/utils/date'
```

将第 47 行的 `watchLogs` 替换为 `dailyStats`：

```js
const dailyStats = ref([])
```

添加 `recentLogs`：

```js
const recentLogs = ref([])
```

- [ ] **Step 2: 修改 computed 属性**

将第 51-64 行的 computed 替换为：

```js
// 热力图数据
const heatmapData = computed(() => {
  return buildHeatmapData(dailyStats.value, selectedYear.value)
})

// 统计数据（直接来自 API）
const stats = ref({
  totalAnime: 0,
  totalEpisodes: 0,
  monthEpisodes: 0,
  streakDays: 0,
})

// 今日状态（从最近记录中计算）
const todayStats = computed(() => getTodayStats(recentLogs.value))
```

- [ ] **Step 3: 修改 `fetchData` 函数**

将第 67-79 行的 `fetchData` 函数替换为：

```js
async function fetchData() {
  if (!userStore.isLoggedIn) return
  loading.value = true
  try {
    const { startDate, endDate } = getYearDateRange(selectedYear.value)
    const [statsRes, recentRes] = await Promise.all([
      getWatchStats(startDate, endDate),
      getRecentLogs(5),
    ])
    // 更新统计数据
    const data = statsRes.data
    stats.value = {
      totalAnime: data.totalAnime ?? 0,
      totalEpisodes: data.totalEpisodes ?? 0,
      monthEpisodes: data.monthEpisodes ?? 0,
      streakDays: data.streakDays ?? 0,
    }
    dailyStats.value = data.dailyStats || []
    recentLogs.value = recentRes.data || []
  } catch {
    dailyStats.value = []
    recentLogs.value = []
  } finally {
    loading.value = false
  }
}
```

- [ ] **Step 4: 修改 watch 中的引用**

将第 88 行的 `watchLogs.value.length` 改为：

```js
  if (val && dailyStats.value.length === 0 && recentLogs.value.length === 0) fetchData()
```

- [ ] **Step 5: 验证前端构建**

```bash
cd d:/Code/fullstack/anime/anime-frontend && npx vite build --mode development 2>&1 | tail -20
```

Expected: 无报错，构建成功

---

## 验证清单

实现完成后，逐项验证：

1. 启动后端，用 Postman/curl 测试 `GET /watch/stats?startDate=2026-01-01&endDate=2026-07-11`（需带 JWT token），确认返回正确的统计数据
2. 测试 `GET /watch/logs/recent?limit=5`，确认返回最近记录含 animeNameCn
3. 启动前端，登录后首页统计卡片正确显示
4. 热力图颜色和数据与之前一致
5. 切换年份时热力图正确更新
6. 最近追番列表正确显示
7. 未登录时仍显示登录引导
8. 新用户（无追番记录）各项显示为 0，不报错
