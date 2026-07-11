# 首页统计 API 设计

**日期：** 2026-07-11  
**目标：** 新增后端统计 API，替代前端"拉全量数据 + 客户端聚合"方案

---

## 1. 背景

当前首页（Home.vue）通过 `GET /watch/logs?pageSize=9999` 一次性拉取全年追番记录，然后在 `src/utils/date.js` 中做客户端聚合（统计卡片、热力图、今日状态、最近记录）。数据量大时浪费带宽且效率低。后端 `WatchLogController` 中有 TODO 注释 `// todo 后续添加按月份，按年的数据统计`，本次实现该功能。

## 2. API 设计

采用**方案3（混合方案）**：2 个新接口，按"统计类"和"记录类"拆分。

### 2.1 `GET /watch/stats` — 统计数据

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| startDate | String (yyyy-MM-dd) | 否 | 每日统计起始日期，不传则默认当年1月1日 |
| endDate | String (yyyy-MM-dd) | 否 | 每日统计结束日期，不传则默认今天 |

**返回：**

```json
{
  "code": 1,
  "msg": "success",
  "data": {
    "totalAnime": 10,
    "totalEpisodes": 200,
    "monthEpisodes": 30,
    "streakDays": 7,
    "dailyStats": [
      { "date": "2026-01-15", "count": 3 },
      { "date": "2026-07-10", "count": 5 }
    ]
  }
}
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| totalAnime | int | 用户追过的去重动漫数 |
| totalEpisodes | int | 累计观看总集数 |
| monthEpisodes | int | 当前自然月观看集数 |
| streakDays | int | 从今天往前连续追番天数（今天没追则从昨天算） |
| dailyStats | array | 每日集数统计，用于热力图 |
| dailyStats[].date | string | 日期 yyyy-MM-dd |
| dailyStats[].count | int | 当天观看集数 |

**实现方式：**

- `totalAnime` / `totalEpisodes`：SQL 聚合查询（`COUNT(DISTINCT anime_id)` + `SUM(ep_count)`）
- `monthEpisodes`：SQL 当月范围 SUM
- `streakDays`：查询用户所有不同 watch_date（降序），Java 层从今天开始向前数连续天数
- `dailyStats`：`SELECT watch_date, SUM(ep_count) FROM watch_log WHERE user_id=? AND watch_date BETWEEN ? AND ? GROUP BY watch_date`

### 2.2 `GET /watch/logs/recent` — 最近记录

**参数：**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| limit | int | 否 | 5 | 返回条数 |

**返回：**

```json
{
  "code": 1,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "animeId": 10,
      "animeNameCn": "刀剑神域",
      "animeCoverUrl": "https://...",
      "watchDate": "2026-07-10",
      "epStart": 1,
      "epEnd": 3,
      "epCount": 3,
      "notes": null
    }
  ]
}
```

**实现方式：**

- SQL JOIN anime 表，按 `watch_date DESC, created_at DESC` 排序，LIMIT N
- 复用现有 `WatchLog` 实体（已包含 `animeNameCn`、`animeCoverUrl` 字段）

---

## 3. 后端改动清单

### 3.1 新增文件

| 文件 | 说明 |
|------|------|
| `pojo/dto/WatchStatsDTO.java` | 统计接口返回 DTO，含内部类 DailyStats |

### 3.2 修改文件

| 文件 | 改动 |
|------|------|
| `mapper/WatchLogMapper.java` | 新增 4 个查询方法：countDistinctAnime、sumEpisodes、sumMonthEpisodes、getDistinctWatchDates、getDailyStats、getRecentLogs |
| `service/WatchLogService.java` | 新增 2 个方法声明：getStats、getRecentLogs |
| `service/impl/WatchLogServiceImpl.java` | 新增 2 个方法实现：getStats（聚合+连续天数计算）、getRecentLogs |
| `controller/WatchLogController.java` | 新增 2 个接口：GET /watch/stats、GET /watch/logs/recent，删除第80行 TODO 注释 |

### 3.3 Mapper SQL 设计

```sql
-- countDistinctAnime: 累计追番去重动漫数
SELECT COUNT(DISTINCT anime_id) FROM watch_log WHERE user_id = #{userId}

-- sumEpisodes: 累计总集数
SELECT COALESCE(SUM(ep_count), 0) FROM watch_log WHERE user_id = #{userId}

-- sumMonthEpisodes: 本月集数
SELECT COALESCE(SUM(ep_count), 0) FROM watch_log 
WHERE user_id = #{userId} AND watch_date BETWEEN #{startDate} AND #{endDate}

-- getDistinctWatchDates: 用于计算连续天数
SELECT DISTINCT watch_date FROM watch_log WHERE user_id = #{userId} ORDER BY watch_date DESC

-- getDailyStats: 每日集数统计
SELECT watch_date, SUM(ep_count) as count FROM watch_log 
WHERE user_id = #{userId} AND watch_date BETWEEN #{startDate} AND #{endDate} 
GROUP BY watch_date ORDER BY watch_date

-- getRecentLogs: 最近N条记录
-- 与 findByUser 同模式：XML 中 JOIN anime 表，SELECT wl.*, a.name_cn as anime_name_cn, a.cover_url as anime_cover_url
-- 按 watch_date DESC, created_at DESC 排序，LIMIT #{limit}
```

---

## 4. 前端改动清单

### 4.1 修改文件

| 文件 | 改动 |
|------|------|
| `src/api/watch.js` | 更新 `getWatchStats` 函数签名（已存在但未实现），新增 `getRecentLogs` 函数 |
| `src/views/Home.vue` | 用 2 个新 API 调用替换原来的 `getWatchLogs({pageSize: 9999})` |
| `src/utils/date.js` | `buildHeatmapData` 的输入从 `dailyCountMap` 改为 `dailyStats` 数组；`getStats` 函数可删除（后端返回），但保留以防其他地方使用 |

### 4.2 Home.vue 数据流变更

**改前：**
```
getWatchLogs({pageSize:9999}) → watchLogs[]
  → computed: heatmapData (buildHeatmapData)
  → computed: stats (getStats)
  → computed: todayStats (getTodayStats)
  → computed: recentLogs (getRecentLogs)
```

**改后：**
```
并行请求:
  getWatchStats(startDate, endDate) → { totalAnime, totalEpisodes, monthEpisodes, streakDays, dailyStats }
  getRecentLogs(5) → recentLogs[]

  → computed: heatmapData (buildHeatmapData from dailyStats)
  → stats 直接使用 API 返回值
  → todayStats 从 recentLogs 计算（今日记录）
```

### 4.3 date.js 简化

- `buildHeatmapData`：第二个参数从 `Map<string,number>` 改为 `Array<{date,count}>`，内部转 Map 逻辑不变
- `getStats`：标记 `@deprecated`，Home.vue 不再使用
- `getTodayStats`：可以保留，用于从 recentLogs 计算今日状态
- `getRecentLogs`：标记 `@deprecated`，Home.vue 改用 API 返回的最近记录

---

## 5. 连续天数计算逻辑（Java 实现）

```java
private int calcStreakDays(List<LocalDate> distinctDates) {
    if (distinctDates.isEmpty()) return 0;
    LocalDate today = LocalDate.now();
    Set<LocalDate> dateSet = new HashSet<>(distinctDates);
    int streak = 0;
    // 如果今天有记录，从今天开始算；否则从昨天开始
    LocalDate cursor = dateSet.contains(today) ? today : today.minusDays(1);
    while (dateSet.contains(cursor)) {
        streak++;
        cursor = cursor.minusDays(1);
    }
    return streak;
}
```

## 6. 验证要点

1. 首页登录后正常显示统计卡片（数量正确）
2. 热力图颜色和数据与之前一致
3. 切换年份时热力图正确更新（发起新请求）
4. 最近追番列表与之前一致
5. 未登录时仍显示登录引导
6. 无数据用户（新用户）各项显示为 0，不报错
