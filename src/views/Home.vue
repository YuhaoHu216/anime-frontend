<template>
  <div class="page-container">
    <h1 class="page-title">动漫推荐</h1>
    <AnimeSearchBar :tags="appStore.tags" @search="handleSearch" />
    <div v-if="loading" class="loading-wrap">
      <el-skeleton v-for="i in 8" :key="i" animated style="width:100%">
        <template #template>
          <div style="aspect-ratio:3/4;background:#f0f0f0;border-radius:8px" />
        </template>
      </el-skeleton>
    </div>
    <template v-else>
      <div v-if="list.length > 0" class="card-grid">
        <AnimeCard v-for="item in list" :key="item.id" :anime="item" />
      </div>
      <el-empty v-else description="暂无动漫数据" />
      <div v-if="total > list.length" class="pagination-wrap">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          background
          @current-change="handlePageChange"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
import { searchAnime } from '@/api/anime'
import AnimeCard from '@/components/anime/AnimeCard.vue'
import AnimeSearchBar from '@/components/anime/AnimeSearchBar.vue'

const appStore = useAppStore()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(12)
const searchParams = ref({})

async function fetchData() {
  loading.value = true
  try {
    const res = await searchAnime({ page: page.value, pageSize: pageSize.value, ...searchParams.value })
    list.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function handleSearch(params) {
  searchParams.value = params
  page.value = 1
  fetchData()
}

function handlePageChange(p) {
  page.value = p
  fetchData()
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.loading-wrap {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
