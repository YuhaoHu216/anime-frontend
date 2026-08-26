/**
 * 日期工具函数 —— 首页 Dashboard 数据计算
 */

/** 获取当前时段：morning | afternoon | evening */
export function getGreetingTime() {
  const h = new Date().getHours()
  if (h >= 5 && h < 12) return 'morning'
  if (h >= 12 && h < 18) return 'afternoon'
  return 'evening'
}

/** 获取中文问候语 */
export function getGreetingText() {
  const map = { morning: '早上好', afternoon: '下午好', evening: '晚上好' }
  return map[getGreetingTime()]
}

/** 获取时段对应图标名（Element Plus Icons） */
export function getGreetingIcon() {
  const map = { morning: 'Sunny', afternoon: 'Sunny', evening: 'Moon' }
  return map[getGreetingTime()]
}

/** 格式化日期为 YYYY-MM-DD */
function formatDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 解析 YYYY-MM-DD 为本地 Date */
function parseDate(str) {
  return new Date(str + 'T00:00:00')
}

/** 今天日期字符串 */
export function getTodayStr() {
  return formatDate(new Date())
}

/** 一年前日期字符串 */
export function getOneYearAgoStr() {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 1)
  return formatDate(d)
}

/** 获取指定年份或「近一年」的起止日期（供 API 查询用） */
export function getYearDateRange(year) {
  if (year === 'recent') {
    return {
      startDate: getOneYearAgoStr(),
      endDate: getTodayStr(),
    }
  }
  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
  }
}

/** 获取可选年份列表（从 2020 到今年） */
export function getAvailableYears() {
  const thisYear = new Date().getFullYear()
  const years = []
  for (let y = thisYear; y >= 2020; y--) {
    years.push(y)
  }
  return years
}

/**
 * 格式化剧集集号：优先用 epNos（逗号分隔），无则从起止集展开为连续集号列表
 * @param {{epNos?:string, epStart?:number, epEnd?:number}} log
 * @returns {string} 如 "3,4,5"
 */
export function formatEpList(log) {
  if (!log) return ''
  if (log.epNos) return log.epNos
  const start = Number(log.epStart)
  const end = Number(log.epEnd)
  if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) return ''
  const nums = []
  for (let i = start; i <= end; i++) nums.push(i)
  return nums.join(',')
}

/** 从每日统计中推导有数据的年份列表（降序，供热力图年份下拉框使用） */
export function getYearsWithData(dailyStats) {
  if (!dailyStats || dailyStats.length === 0) return []
  const years = new Set()
  for (const item of dailyStats) {
    if (item.count > 0) years.add(Number(item.date.slice(0, 4)))
  }
  return [...years].sort((a, b) => b - a)
}

/**
 * 获取星期几（0=周日, 1=周一, ..., 6=周六）
 * 与 JS Date.getDay() 一致
 */
export function getDayOfWeek(dateStr) {
  return parseDate(dateStr).getDay()
}

/** 根据集数返回热力图颜色等级 (0-4) */
export function getHeatLevel(count) {
  if (!count || count <= 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  return 4
}

/** 热力图等级对应的 CSS 颜色 */
export const HEAT_COLORS = ['#ffedd9', '#ffd3ae', '#ffb37d', '#ff9a5c', '#e6703f']

/**
 * 构建热力图数据（始终生成全年完整网格，无数据则全为 0 级灰色）
 * @param {Array<{date:string,count:number}>} dailyStats - 每日统计数据数组
 * @param {number} year - 目标年份
 * @returns {{ weeks: Array<Array<{date:string,count:number,level:number}|null>>, monthLabels: Array<{label:string,colIndex:number}> }}
 */
export function buildHeatmapData(dailyStats, year) {
  // 从 dailyStats 数组构建 date -> count 映射
  const dailyCountMap = new Map()
  if (dailyStats && dailyStats.length > 0) {
    for (const item of dailyStats) {
      dailyCountMap.set(item.date, item.count || 0)
    }
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const recentMode = year === 'recent'

  // 起始日期：按年模式为目标年份 1月1日，近一年模式为一年前的今天，均前推到所在周的周一
  let start
  let end
  if (recentMode) {
    start = new Date(today)
    start.setFullYear(start.getFullYear() - 1)
    end = new Date(today)
  } else {
    start = new Date(year, 0, 1)
    end = new Date(year === today.getFullYear() ? today : new Date(year, 11, 31))
  }

  const startDay = start.getDay()
  const mondayOffset = startDay === 0 ? -6 : 1 - startDay
  start.setDate(start.getDate() + mondayOffset)

  // 结束日期后推到所在周的周日
  const endDay = end.getDay()
  if (endDay !== 0) {
    end.setDate(end.getDate() + (7 - endDay))
  }

  if (start > end) {
    return { weeks: [], monthLabels: [] }
  }

  // 按周构建网格
  const weeks = []
  const monthLabels = []
  const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
  let lastMonthKey = ''
  const cursor = new Date(start)

  while (cursor <= end) {
    const week = []
    const colIndex = weeks.length

    for (let day = 0; day < 7; day++) {
      const dateStr = formatDate(cursor)
      const isFuture = cursor > today

      // 记录月份标签（每列只检查周一）
      if (day === 0) {
        const m = cursor.getMonth()
        const y = cursor.getFullYear()
        // 近一年模式用「年-月」作 key，避免跨年首尾同月合并；按年模式只区分月份
        const monthKey = recentMode ? `${y}-${m}` : m
        if (monthKey !== lastMonthKey) {
          lastMonthKey = monthKey
          // 按年模式跳过不属于目标年份的月份（如上一年12月），避免与1月标签重叠
          if (recentMode || y === year) {
            const label = recentMode ? `${y}/${m + 1}` : monthNames[m]
            monthLabels.push({ label, colIndex })
          }
        }
      }

      if (isFuture) {
        week.push(null)
      } else {
        const count = dailyCountMap.get(dateStr) || 0
        week.push({ date: dateStr, count, level: getHeatLevel(count) })
      }

      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  }

  return { weeks, monthLabels }
}

/**
 * 聚合统计数据
 * @param {Array} watchLogs - 追番记录数组
 * @returns {{ totalAnime: number, totalEpisodes: number, monthEpisodes: number, streakDays: number }}
 * @deprecated 后端已提供 GET /watch/stats 接口，首页不再使用此函数
 */
export function getStats(watchLogs) {
  if (!watchLogs || watchLogs.length === 0) {
    return { totalAnime: 0, totalEpisodes: 0, monthEpisodes: 0, streakDays: 0 }
  }

  const animeSet = new Set()
  let totalEpisodes = 0
  let monthEpisodes = 0
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  for (const log of watchLogs) {
    if (log.animeId) animeSet.add(log.animeId)
    totalEpisodes += log.epCount || 0
    if (log.watchDate && log.watchDate.startsWith(thisMonth)) {
      monthEpisodes += log.epCount || 0
    }
  }

  // 计算连续追番天数
  const todayStr = getTodayStr()
  const dateSet = new Set()
  for (const log of watchLogs) {
    if (log.watchDate) dateSet.add(log.watchDate)
  }

  let streakDays = 0
  const cursor = parseDate(todayStr)
  while (dateSet.has(formatDate(cursor))) {
    streakDays++
    cursor.setDate(cursor.getDate() - 1)
  }

  return { totalAnime: animeSet.size, totalEpisodes, monthEpisodes, streakDays }
}

/**
 * 获取今日追番统计
 * @param {Array} watchLogs
 * @returns {{ watched: boolean, episodeCount: number }}
 */
export function getTodayStats(watchLogs) {
  const todayStr = getTodayStr()
  let episodeCount = 0
  for (const log of watchLogs) {
    if (log.watchDate === todayStr) {
      episodeCount += log.epCount || 0
    }
  }
  return { watched: episodeCount > 0, episodeCount }
}

/**
 * 获取最近 N 条追番记录
 * @param {Array} watchLogs
 * @param {number} n
 * @returns {Array}
 * @deprecated 后端已提供 GET /watch/logs/recent 接口，首页不再使用此函数
 */
export function getRecentLogs(watchLogs, n = 5) {
  if (!watchLogs || watchLogs.length === 0) return []
  return [...watchLogs]
    .sort((a, b) => {
      if (a.watchDate !== b.watchDate) return b.watchDate.localeCompare(a.watchDate)
      return (b.id || 0) - (a.id || 0)
    })
    .slice(0, n)
}

/**
 * 格式化 ISO 时间为 yyyy-MM-dd HH:mm（24 小时制）
 * @param {string} str - 如 2026-08-26T14:05:00
 * @returns {string}
 */
export function formatDateTime(str) {
  if (!str) return ''
  const d = new Date(str)
  if (Number.isNaN(d.getTime())) return str
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
