<template>
  <div class="share-page">
    <!-- 顶部导航 -->
    <header class="share-header">
      <router-link to="/home" class="share-logo">番屿</router-link>
      <div class="share-actions">
        <template v-if="userStore.isLoggedIn">
          <el-button text @click="$router.push('/home')">进入我的主页</el-button>
        </template>
        <template v-else>
          <el-button text @click="$router.push('/login')">登录</el-button>
          <el-button type="primary" size="small" @click="$router.push('/register')">注册</el-button>
        </template>
      </div>
    </header>

    <main class="share-main">
      <div v-if="loading" v-loading="loading" style="min-height:300px" />

      <template v-else-if="profile">
        <!-- 个人信息 -->
        <section v-if="profile.privacy.profilePublic" class="share-profile-card">
          <el-avatar :size="80" :src="getFileUrl(profile.user.avatarUrl)" />
          <div class="profile-text">
            <h2>{{ profile.user.username || profile.user.account }}</h2>
            <p v-if="profile.user.createdAt">加入于 {{ (profile.user.createdAt || '').slice(0, 10) }}</p>
          </div>
        </section>

        <!-- 追番统计 -->
        <section v-if="profile.privacy.watchPublic" class="share-section">
          <StatCards :stats="stats" :loading="false" />
          <ContributionHeatmap
            :heatmap-data="heatmapData"
            :year="selectedYear"
            :loading="false"
            :show-recent="true"
            :available-years="profile.availableYears"
            :fetch-day-logs="fetchShareDayLogs"
            @year-change="handleYearChange"
          />
          <TodayStatus :today-stats="todayStats" :recent-logs="profile.recentLogs || []" :loading="false" />
        </section>

        <!-- 收藏夹 -->
        <section v-if="profile.privacy.collectionPublic" class="share-section">
          <h3 class="section-title">收藏夹</h3>
          <div v-if="profile.publicCollections?.length" class="collection-list">
            <div
              v-for="col in profile.publicCollections"
              :key="col.id"
              class="collection-card"
              @click="$router.push({ path: `/share/collections/${col.id}`, query: { name: col.name } })"
            >
              <h4 class="col-name">{{ col.name }}</h4>
              <p v-if="col.description" class="col-desc">{{ col.description }}</p>
              <span class="col-count">{{ col.itemCount ?? 0 }} 部动漫</span>
            </div>
          </div>
          <el-empty v-else description="暂无公开收藏夹" :image-size="80" />
        </section>

        <!-- 全部隐藏 -->
        <div v-if="allHidden" class="share-empty">
          <el-empty description="该用户未公开任何信息" />
        </div>
      </template>

      <!-- 用户不存在 -->
      <el-empty v-else description="用户不存在" />
    </main>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getShareProfile, getShareLogsByDate } from '@/api/share'
import { getFileUrl } from '@/api/file'
import { buildHeatmapData, getYearDateRange, getTodayStats } from '@/utils/date'
import StatCards from '@/components/home/StatCards.vue'
import ContributionHeatmap from '@/components/home/ContributionHeatmap.vue'
import TodayStatus from '@/components/home/TodayStatus.vue'

const route = useRoute()
const userStore = useUserStore()
const loading = ref(false)
const profile = ref(null)
const selectedYear = ref('recent')
const heatmapData = ref({ weeks: [], monthLabels: [] })

const stats = computed(() => profile.value?.stats || {})
const todayStats = computed(() => getTodayStats(profile.value?.recentLogs || []))
const allHidden = computed(() => {
  const p = profile.value?.privacy
  return p && !p.profilePublic && !p.collectionPublic && !p.watchPublic
})

function updateHeatmap() {
  heatmapData.value = buildHeatmapData(profile.value?.stats?.dailyStats || [], selectedYear.value)
}

watch([profile, selectedYear], updateHeatmap, { immediate: true })

async function fetchData() {
  loading.value = true
  try {
    const { startDate, endDate } = getYearDateRange(selectedYear.value)
    const res = await getShareProfile(route.params.account, { startDate, endDate })
    profile.value = res.data
  } catch {
    profile.value = null
  } finally {
    loading.value = false
  }
}

function handleYearChange(year) {
  selectedYear.value = year
  fetchData()
}

// 热力图点击：按日期拉取公开追番记录
function fetchShareDayLogs(date) {
  return getShareLogsByDate(route.params.account, date).then((r) => r.data || [])
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.share-page {
  min-height: 100vh;
  background: #fff6f1;
}

.share-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  padding: 0 24px;
  background: #fff;
  border-bottom: 1px solid #f5e6dc;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.share-logo {
  font-size: 18px;
  font-weight: 700;
  color: #ff8a5c;
  letter-spacing: 1px;
  text-decoration: none;
}

.share-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.share-main {
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.share-profile-card {
  display: flex;
  align-items: center;
  gap: 20px;
  background: #fff;
  border-radius: 12px;
  padding: 28px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

  h2 { margin: 0 0 6px; color: #5c4b55; font-size: 22px; }
  p { margin: 0; color: #b79b8f; font-size: 13px; }
}

.share-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.collection-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.collection-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px 20px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;

  &:hover { transform: translateY(-2px); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1); }

  .col-name { margin: 0 0 4px; font-size: 16px; font-weight: 600; color: #303133; }
  .col-desc { margin: 0 0 6px; font-size: 13px; color: #909399; }
  .col-count { font-size: 13px; color: #9a8477; }
}

.share-empty {
  padding: 40px 0;
}

@media (max-width: 768px) {
  .share-main { padding: 20px 12px; }
}
</style>
