<template>
  <div v-loading="loading" class="today-status-wrapper">
    <!-- 无任何追番记录 -->
    <el-empty v-if="!loading && recentLogs.length === 0" description="还没有追番记录，快去追番吧！">
      <el-button type="primary" @click="$router.push('/anime')">浏览动漫</el-button>
    </el-empty>

    <template v-else>
      <!-- 今日状态卡片 -->
      <el-card shadow="hover" class="today-card" :class="{ 'has-watched': todayStats.watched }">
        <div class="today-card-inner">
          <el-icon :size="32" :color="todayStats.watched ? '#5cbf95' : '#9a8477'">
            <CircleCheckFilled v-if="todayStats.watched" />
            <InfoFilled v-else />
          </el-icon>
          <div class="today-text">
            <p class="today-title">
              {{ todayStats.watched ? `今天已追番 ${todayStats.episodeCount} 集，继续保持！` : '今天还没追番哦' }}
            </p>
            <p v-if="!todayStats.watched" class="today-encourage">{{ encourageText }}</p>
          </div>
        </div>
      </el-card>

      <!-- 最近追番记录 -->
      <div v-if="recentLogs.length > 0" class="recent-section">
        <h3 class="section-title">最近追番</h3>
        <div class="recent-list">
          <div v-for="log in recentLogs" :key="log.id" class="recent-item">
            <span class="recent-date">{{ log.watchDate }}</span>
            <span class="recent-anime">{{ log.animeNameCn || '未知动漫' }}</span>
            <span class="recent-eps">{{ formatEpList(log) }}（{{ log.epCount }}集）</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CircleCheckFilled, InfoFilled } from '@element-plus/icons-vue'
import { formatEpList } from '@/utils/date'

const props = defineProps({
  todayStats: { type: Object, default: () => ({ watched: false, episodeCount: 0 }) },
  recentLogs: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})

const encouragePool = [
  '追番不积极，思想有问题！',
  '快去找部动漫看看吧~',
  '好习惯需要每天坚持！',
  '今天的番剧在等着你呢！',
]

const encourageText = computed(() => {
  return encouragePool[Math.floor(Math.random() * encouragePool.length)]
})
</script>

<style lang="scss" scoped>
.today-status-wrapper {
  position: relative;
}

.today-card {
  margin-bottom: 20px;
  border-left: 4px solid #f5e6dc;
  transition: border-color 0.3s;

  &.has-watched {
    border-left-color: #5cbf95;
  }

  :deep(.el-card__body) {
    padding: 20px 24px;
  }
}

.today-card-inner {
  display: flex;
  align-items: center;
  gap: 16px;
}

.today-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.today-title {
  font-size: 16px;
  font-weight: 600;
  color: #5c4b55;
  margin: 0;
}

.today-encourage {
  font-size: 14px;
  color: #9a8477;
  margin: 0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #5c4b55;
  margin: 0 0 12px;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  border: 1px solid #f5e6dc;
  border-radius: 8px;
  overflow: hidden;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid #f5e6dc;
  font-size: 14px;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background-color: #fff0e5;
  }
}

.recent-date {
  color: #9a8477;
  flex-shrink: 0;
  width: 90px;
}

.recent-anime {
  color: #5c4b55;
  font-weight: 500;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-eps {
  color: #9a8477;
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .recent-item {
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .recent-date {
    width: auto;
  }
}
</style>
