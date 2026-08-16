<template>
  <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">动漫浏览</h1>
      <el-button v-if="userStore.isLoggedIn" type="primary" @click="$router.push('/anime/submit')">
        <el-icon><Plus /></el-icon>{{ userStore.isAdmin ? '添加动漫' : '提交动漫' }}
      </el-button>
    </div>
    <AnimeSearchBar :tags="appStore.tags" @search="handleSearch" />
    <div v-if="loading" v-loading="loading" style="min-height:200px" />
    <template v-else>
      <div v-if="list.length > 0" class="card-grid">
        <AnimeCard v-for="item in list" :key="item.id" :anime="item" />
      </div>
      <el-empty v-else description="没有找到相关动漫" />
      <div class="pagination-wrap">
        <el-pagination
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          background
          @current-change="handlePageChange"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useAppStore } from '@/stores/app'
import { searchAnime } from '@/api/anime'
import AnimeCard from '@/components/anime/AnimeCard.vue'
import AnimeSearchBar from '@/components/anime/AnimeSearchBar.vue'

const userStore = useUserStore()
const appStore = useAppStore()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(24)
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
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
