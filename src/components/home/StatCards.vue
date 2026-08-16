<template>
  <div v-loading="loading" class="stat-cards-wrapper">
    <div class="stat-cards">
      <el-card v-for="card in cards" :key="card.label" shadow="hover" class="stat-card">
        <div class="stat-card-inner">
          <div class="stat-icon" :style="{ backgroundColor: card.bgColor }">
            <el-icon :size="22" :color="card.iconColor">
              <component :is="card.icon" />
            </el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ card.value }}</span>
            <span class="stat-label">{{ card.label }}</span>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { VideoCamera, VideoPlay, Calendar, TrendCharts } from '@element-plus/icons-vue'

const props = defineProps({
  stats: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
})

const cards = computed(() => [
  {
    label: '累计追番动漫',
    value: `${props.stats.totalAnime ?? 0} 部`,
    icon: VideoCamera,
    bgColor: '#ffe8da',
    iconColor: '#ff9a5c',
  },
  {
    label: '累计观看集数',
    value: `${props.stats.totalEpisodes ?? 0} 集`,
    icon: VideoPlay,
    bgColor: '#e3f5ec',
    iconColor: '#5cbf95',
  },
  {
    label: '本月观看集数',
    value: `${props.stats.monthEpisodes ?? 0} 集`,
    icon: Calendar,
    bgColor: '#fff3d6',
    iconColor: '#e6a23c',
  },
  {
    label: '连续追番天数',
    value: `${props.stats.streakDays ?? 0} 天`,
    icon: TrendCharts,
    bgColor: '#ffe4e0',
    iconColor: '#ff8a80',
  },
])
</script>

<style lang="scss" scoped>
.stat-cards-wrapper {
  position: relative;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  :deep(.el-card__body) {
    padding: 20px;
  }
}

.stat-card-inner {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #5c4b55;
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: #b79b8f;
}

@media (max-width: 768px) {
  .stat-cards {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .stat-value {
    font-size: 20px;
  }
}
</style>
