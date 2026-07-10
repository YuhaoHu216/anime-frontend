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
import { getWatchLogs } from '@/api/watch'
import {
  getYearDateRange,
  buildHeatmapData,
  getStats,
  getTodayStats,
  getRecentLogs,
} from '@/utils/date'
import WelcomeBanner from '@/components/home/WelcomeBanner.vue'
import StatCards from '@/components/home/StatCards.vue'
import ContributionHeatmap from '@/components/home/ContributionHeatmap.vue'
import TodayStatus from '@/components/home/TodayStatus.vue'

const userStore = useUserStore()
const loading = ref(false)
const watchLogs = ref([])
const selectedYear = ref(new Date().getFullYear())

// 热力图数据：始终构建全年网格（无数据则全为灰色空位）
const heatmapData = computed(() => {
  const dailyCountMap = new Map()
  for (const log of watchLogs.value) {
    if (!log.watchDate) continue
    const prev = dailyCountMap.get(log.watchDate) || 0
    dailyCountMap.set(log.watchDate, prev + (log.epCount || 0))
  }
  return buildHeatmapData(dailyCountMap, selectedYear.value)
})

const stats = computed(() => getStats(watchLogs.value))
const todayStats = computed(() => getTodayStats(watchLogs.value))
const recentLogs = computed(() => getRecentLogs(watchLogs.value, 5))

// 获取追番数据
async function fetchData() {
  if (!userStore.isLoggedIn) return
  loading.value = true
  try {
    const { startDate, endDate } = getYearDateRange(selectedYear.value)
    const res = await getWatchLogs({ startDate, endDate, pageSize: 9999 })
    watchLogs.value = res.data?.rows || []
  } catch {
    watchLogs.value = []
  } finally {
    loading.value = false
  }
}

function handleYearChange(year) {
  selectedYear.value = year
  fetchData()
}

// 登录后自动拉取数据
watch(() => userStore.isLoggedIn, (val) => {
  if (val && watchLogs.value.length === 0) fetchData()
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
