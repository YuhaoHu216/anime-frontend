<template>
  <div class="page-container home-dashboard">
    <!-- 欢迎横幅：始终显示 -->
    <WelcomeBanner :username="userStore.userInfo?.username || ''" />

    <!-- 已登录：Dashboard -->
    <template v-if="userStore.isLoggedIn">
      <StatCards :stats="stats" :loading="loading" />
      <ContributionHeatmap
        :heatmap-data="heatmapData"
        :year="selectedYear"
        :loading="loading"
        :show-recent="true"
        :available-years="availableYears"
        :fetch-day-logs="fetchHomeDayLogs"
        @year-change="handleYearChange"
      />
      <TodayStatus :today-stats="todayStats" :recent-logs="recentLogs" :loading="loading" />
    </template>

    <!-- 未登录：引导登录 -->
    <div v-else class="home-login-prompt">
      <el-card shadow="hover">
        <el-empty description="登录后可查看追番统计" :image-size="100">
          <el-button type="primary" @click="$router.push('/login')">去登录</el-button>
          <el-button style="margin-left: 12px" @click="$router.push('/anime')">先逛逛</el-button>
        </el-empty>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getWatchStats, getRecentLogs, getWatchLogsByDate } from '@/api/watch'
import {
  getYearDateRange,
  buildHeatmapData,
  getTodayStats,
  getTodayStr,
  getYearsWithData,
} from '@/utils/date'
import WelcomeBanner from '@/components/home/WelcomeBanner.vue'
import StatCards from '@/components/home/StatCards.vue'
import ContributionHeatmap from '@/components/home/ContributionHeatmap.vue'
import TodayStatus from '@/components/home/TodayStatus.vue'

const userStore = useUserStore()
const loading = ref(false)
const dailyStats = ref([])
const recentLogs = ref([])
const selectedYear = ref('recent')
const availableYears = ref([])

// 统计数据（直接来自 API）
const stats = ref({
  totalAnime: 0,
  totalEpisodes: 0,
  monthEpisodes: 0,
  streakDays: 0,
  longestStreakDays: 0,
  longestStreakStart: null,
  longestStreakEnd: null,
  longestStreakEpisodes: 0,
})

// 热力图数据：用 ref + watch 保证显式更新
const heatmapData = ref({ weeks: [], monthLabels: [] })

function updateHeatmap() {
  heatmapData.value = buildHeatmapData(dailyStats.value, selectedYear.value)
}

watch([dailyStats, selectedYear], () => updateHeatmap(), { immediate: true })

// 今日状态（从最近记录中计算）
const todayStats = computed(() => getTodayStats(recentLogs.value))

// 获取数据
async function fetchData() {
  if (!userStore.isLoggedIn) return
  loading.value = true
  try {
    const { startDate, endDate } = getYearDateRange(selectedYear.value)
    const [statsRes, allRes, recentRes] = await Promise.all([
      getWatchStats(startDate, endDate),
      getWatchStats('2020-01-01', getTodayStr()),
      getRecentLogs(5),
    ])
    // 更新统计数据
    const data = statsRes.data
    stats.value = {
      totalAnime: data.totalAnime ?? 0,
      totalEpisodes: data.totalEpisodes ?? 0,
      monthEpisodes: data.monthEpisodes ?? 0,
      streakDays: data.streakDays ?? 0,
      longestStreakDays: data.longestStreakDays ?? 0,
      longestStreakStart: data.longestStreakStart ?? null,
      longestStreakEnd: data.longestStreakEnd ?? null,
      longestStreakEpisodes: data.longestStreakEpisodes ?? 0,
    }
    dailyStats.value = data.dailyStats || []
    recentLogs.value = recentRes.data || []
    // 推导有数据的年份（供热力图年份下拉框使用）
    availableYears.value = getYearsWithData(allRes.data?.dailyStats)
  } catch {
    dailyStats.value = []
    recentLogs.value = []
  } finally {
    loading.value = false
  }
}

function handleYearChange(year) {
  selectedYear.value = year
  fetchData()
}

// 热力图点击：按日期拉取当日追番记录
function fetchHomeDayLogs(date) {
  return getWatchLogsByDate(date).then((r) => r.data || [])
}

// 登录后自动拉取数据
watch(() => userStore.isLoggedIn, (val) => {
  if (val && dailyStats.value.length === 0 && recentLogs.value.length === 0) fetchData()
})

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.home-dashboard {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.home-login-prompt {
  max-width: 480px;
  margin: 40px auto 0;
}

@media (max-width: 768px) {
  .home-dashboard {
    gap: 16px;
    padding: 12px;
  }
}
</style>
