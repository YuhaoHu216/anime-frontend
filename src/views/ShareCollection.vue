<template>
  <div class="share-page">
    <header class="share-header">
      <button class="back-btn" @click="$router.back()">
        <el-icon><ArrowLeft /></el-icon>返回
      </button>
      <router-link to="/home" class="share-logo">动漫追番</router-link>
      <span class="header-placeholder" />
    </header>

    <main class="share-main">
      <h2 class="page-title">{{ collectionName }}</h2>

      <div v-if="loading" v-loading="loading" style="min-height:200px" />
      <template v-else>
        <div v-if="items.length > 0" class="card-grid">
          <div
            v-for="item in items"
            :key="item.id"
            class="anime-card"
            @click="$router.push(`/anime/${item.animeId}`)"
          >
            <div class="card-cover">
              <img :src="getFileUrl(item.animeCoverUrl)" :alt="item.animeNameCn" />
            </div>
            <div class="card-info">
              <h3 class="card-title">{{ item.animeNameCn }}</h3>
              <p v-if="item.animeNameJp" class="card-subtitle">{{ item.animeNameJp }}</p>
              <div class="card-meta">
                <span v-if="item.animeBangumiScore" class="card-score">
                  <el-icon><StarFilled /></el-icon>{{ item.animeBangumiScore }}
                </span>
                <span class="card-episode">{{ item.animeEpisode || '?' }}集</span>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else description="收藏夹为空" />

        <div class="pagination-wrap">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="total, prev, pager, next"
            background
            @current-change="p => { page = p; fetchData() }"
          />
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, StarFilled } from '@element-plus/icons-vue'
import { getPublicCollectionItems } from '@/api/share'
import { getFileUrl } from '@/api/file'

const route = useRoute()
const loading = ref(false)
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const collectionName = ref(route.query.name || '公开收藏夹')

async function fetchData() {
  loading.value = true
  try {
    const res = await getPublicCollectionItems(route.params.id, { page: page.value, pageSize: pageSize.value })
    items.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch {
    items.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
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

.back-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  color: #9a8477;
  cursor: pointer;
  font-size: 14px;
  padding: 0;

  &:hover { color: #ff8a5c; }
}

.share-logo {
  font-size: 18px;
  font-weight: 700;
  color: #ff8a5c;
  letter-spacing: 1px;
  text-decoration: none;
}

.header-placeholder { width: 48px; }

.share-main {
  max-width: 860px;
  margin: 0 auto;
  padding: 32px 20px;
}

.page-title {
  margin: 0 0 20px;
  color: #5c4b55;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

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
  aspect-ratio: 7/10;
  overflow: hidden;
  background: #fff0e5;

  img { width: 100%; height: 100%; object-fit: cover; }
}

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

.card-episode { color: #9a8477; }

.pagination-wrap { display: flex; justify-content: center; margin-top: 24px; }

@media (max-width: 768px) {
  .share-main { padding: 20px 12px; }
}
</style>
