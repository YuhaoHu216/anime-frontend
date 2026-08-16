<template>
  <div class="anime-card" @click="$router.push(`/anime/${anime.id}`)">
    <div class="card-cover">
      <img :src="coverSrc" :alt="anime.nameCn" @error="onImgError" />
      <span v-if="statusText" class="card-status" :class="statusClass">{{ statusText }}</span>
    </div>
    <div class="card-info">
      <h3 class="card-title">{{ anime.nameCn }}</h3>
      <p v-if="anime.nameJp" class="card-subtitle">{{ anime.nameJp }}</p>
      <div class="card-meta">
        <span v-if="anime.bangumiScore" class="card-score">
          <el-icon><StarFilled /></el-icon>{{ anime.bangumiScore }}
        </span>
        <span v-if="anime.episode" class="card-episode">{{ anime.episode }}集</span>
      </div>
      <div v-if="anime.tags?.length" class="card-tags">
        <el-tag v-for="tag in anime.tags.slice(0, 3)" :key="tag.id" size="small" type="info">
          {{ tag.name }}
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { getFileUrl } from '@/api/file'

const props = defineProps({
  anime: { type: Object, required: true },
})

const imgFailed = ref(false)

const coverSrc = computed(() => {
  if (imgFailed.value) return ''
  return getFileUrl(props.anime.coverUrl) || ''
})

const statusText = computed(() => {
  const map = { airing: '连载中', finished: '已完结', upcoming: '未开播' }
  return map[props.anime.reviewStatus] || ''
})

const statusClass = computed(() => {
  return {
    airing: 'status-airing',
    finished: 'status-finished',
    upcoming: 'status-upcoming',
  }[props.anime.reviewStatus] || ''
})

function onImgError() {
  imgFailed.value = true
}
</script>

<style lang="scss" scoped>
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
</style>
