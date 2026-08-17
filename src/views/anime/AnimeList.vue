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
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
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

// 记住列表滚动位置，从详情返回时恢复
// 用 sessionStorage 持久化，避免模块级变量因热更新/重载被重置
const SCROLL_KEY = 'anime-list-scroll'
const PAGE_KEY = 'anime-list-page'
const SEARCH_KEY = 'anime-list-search'
const RESTORE_KEY = 'anime-list-restore'
let savedScrollTop = Number(sessionStorage.getItem(SCROLL_KEY) || 0)
let shouldRestoreScroll = sessionStorage.getItem(RESTORE_KEY) === '1'

function getScroller() {
  return document.querySelector('.main-content')
}

function persistScroll(value) {
  savedScrollTop = value
  sessionStorage.setItem(SCROLL_KEY, String(value))
}

// 实时记录滚动位置（不依赖离开守卫的触发时机，该时机可能晚于位置被重置）
function saveScroll() {
  if (shouldRestoreScroll) return // 已点击卡片离开，后续位置被收回 0 的事件不再覆盖已保存的位置
  const scroller = getScroller()
  if (scroller) persistScroll(scroller.scrollTop)
}

async function fetchData() {
  loading.value = true
  try {
    const res = await searchAnime({ page: page.value, pageSize: pageSize.value, ...searchParams.value })
    list.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
  // 等列表渲染完成后再恢复滚动位置（避免 loading 时内容变矮导致位置被浏览器收回顶部）
  await nextTick()
  const scroller = getScroller()
  // 从 sessionStorage 读取最终位置（模块变量可能因热更新被重置）
  const target = savedScrollTop || Number(sessionStorage.getItem(SCROLL_KEY) || 0)
  if (scroller && shouldRestoreScroll && target > 0) scroller.scrollTop = target
  shouldRestoreScroll = false
  sessionStorage.setItem(RESTORE_KEY, '0')
}

function handleSearch(params) {
  searchParams.value = params
  page.value = 1
  sessionStorage.setItem(SEARCH_KEY, JSON.stringify(params))
  sessionStorage.setItem(PAGE_KEY, '1')
  fetchData()
}

function handlePageChange(p) {
  page.value = p
  sessionStorage.setItem(PAGE_KEY, String(p))
  fetchData()
}

// 离开列表页时标记需要恢复；位置兜底（若此时还没被重置则记录，否则用实时记录的值）
onBeforeRouteLeave(() => {
  const scroller = getScroller()
  if (scroller && scroller.scrollTop > 0) persistScroll(scroller.scrollTop)
  sessionStorage.setItem(PAGE_KEY, String(page.value))
  sessionStorage.setItem(SEARCH_KEY, JSON.stringify(searchParams.value))
  shouldRestoreScroll = true
  sessionStorage.setItem(RESTORE_KEY, '1')
})

onMounted(() => {
  // 从列表离开后返回：恢复上次的页码和搜索条件；否则从第一页顶部开始
  if (shouldRestoreScroll) {
    page.value = Number(sessionStorage.getItem(PAGE_KEY) || 1)
    const savedSearch = sessionStorage.getItem(SEARCH_KEY)
    searchParams.value = savedSearch ? JSON.parse(savedSearch) : {}
  } else {
    page.value = 1
    searchParams.value = {}
  }
  getScroller()?.addEventListener('scroll', saveScroll)
  fetchData()
})

onBeforeUnmount(() => {
  getScroller()?.removeEventListener('scroll', saveScroll)
})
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
