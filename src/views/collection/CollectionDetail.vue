<template>
  <LoginGuard>
    <div class="page-container">
    <div class="page-header">
      <div>
        <el-button text @click="$router.push('/collections')">
          <el-icon><ArrowLeft /></el-icon>返回
        </el-button>
        <h1 class="page-title" style="display:inline;margin-left:8px">{{ collection?.name }}</h1>
      </div>
    </div>

    <div v-if="loading" v-loading="loading" style="min-height:200px" />
    <template v-else>
      <el-table v-if="items.length > 0" :data="items" stripe>
        <el-table-column label="封面" width="80">
          <template #default="{ row }">
            <el-image :src="getFileUrl(row.animeCoverUrl)" style="width:50px;height:70px;border-radius:4px" fit="cover" />
          </template>
        </el-table-column>
        <el-table-column prop="animeNameCn" label="动漫名称" min-width="150" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.animeState" size="small">{{ row.animeState }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="animeEpisode" label="集数" width="80">
          <template #default="{ row }">{{ row.animeEpisode || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text type="danger" @click="handleRemove(row)">移除</el-button>
            <el-button text type="primary" @click="handleOpenMove(row)">移动</el-button>
          </template>
        </el-table-column>
      </el-table>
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

    <CollectionMoveDialog
      v-if="showMove"
      :anime-id="movingItem.animeId"
      :from-id="Number($route.params.id)"
      :collections="allCollections"
      @close="showMove = false"
      @moved="showMove = false; fetchData()"
    />
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCollectionItems, getCollections, removeFromCollection } from '@/api/collection'
import { getFileUrl } from '@/api/file'
import CollectionMoveDialog from '@/components/collection/CollectionMoveDialog.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const route = useRoute()
const loading = ref(false)
const collection = ref({ name: '' })
const items = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const allCollections = ref([])
const showMove = ref(false)
const movingItem = ref({})

async function fetchData() {
  loading.value = true
  try {
    const [itemsRes, colRes] = await Promise.all([
      getCollectionItems(route.params.id, page.value, pageSize.value),
      getCollections(),
    ])
    items.value = itemsRes.data?.rows || []
    total.value = itemsRes.data?.total || 0
    allCollections.value = colRes.data || []
    collection.value = allCollections.value.find(c => c.id === Number(route.params.id)) || { name: '' }
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

async function handleRemove(row) {
  try {
    await ElMessageBox.confirm(`确定将「${row.animeNameCn}」从收藏夹移除？`, '提示', { type: 'warning' })
  } catch { return }
  try {
    await removeFromCollection(route.params.id, row.animeId)
    ElMessage.success('移除成功')
    fetchData()
  } catch { /* handled */ }
}

function handleOpenMove(row) {
  movingItem.value = row
  showMove.value = true
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.page-header { margin-bottom: 20px; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 20px; }
</style>
