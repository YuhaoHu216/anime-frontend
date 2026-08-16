<template>
  <LoginGuard>
    <div class="page-container">
    <div class="page-header">
      <h1 class="page-title">追番记录</h1>
      <el-button type="primary" @click="showAdd = true">
        <el-icon><Plus /></el-icon>添加记录
      </el-button>
    </div>

    <!-- 筛选 -->
    <div class="filter-bar">
      <el-date-picker
        v-model="filters.dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="YYYY-MM-DD"
        @change="handleFilter"
      />
      <el-button @click="resetFilters">重置</el-button>
    </div>

    <el-table v-if="list.length > 0" :data="list" stripe v-loading="loading">
      <el-table-column prop="watchDate" label="日期" width="120" />
      <el-table-column prop="animeNameCn" label="动漫" min-width="150" />
      <el-table-column label="观看剧集" min-width="180">
        <template #default="{ row }">
          <template v-if="row.epNos">{{ row.epNos }}</template>
          <template v-else>E{{ row.epStart }} - E{{ row.epEnd }} ({{ row.epCount }}集)</template>
        </template>
      </el-table-column>
      <el-table-column prop="notes" label="备注" min-width="150">
        <template #default="{ row }">{{ row.notes || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button text type="primary" @click="handleEdit(row)">编辑</el-button>
          <el-button text type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-else description="暂无追番记录" />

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

    <!-- 弹窗 -->
    <WatchLogForm
      v-if="showAdd"
      @close="showAdd = false"
      @saved="showAdd = false; fetchData()"
    />
    <WatchLogForm
      v-if="showEdit"
      :is-edit="true"
      :initial-values="editData"
      @close="showEdit = false"
      @saved="showEdit = false; fetchData()"
    />
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getWatchLogs, deleteWatchLog } from '@/api/watch'
import WatchLogForm from '@/components/watch/WatchLogForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const showAdd = ref(false)
const showEdit = ref(false)
const editData = ref({})

const filters = reactive({
  dateRange: null,
})

async function fetchData() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (filters.dateRange) {
      params.startDate = filters.dateRange[0]
      params.endDate = filters.dateRange[1]
    }
    const res = await getWatchLogs(params)
    list.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function handleFilter() { page.value = 1; fetchData() }
function resetFilters() { filters.dateRange = null; page.value = 1; fetchData() }

function handleEdit(row) {
  editData.value = { ...row }
  showEdit.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定删除该记录？', '提示', { type: 'warning' })
  } catch { return }
  try {
    await deleteWatchLog(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch { /* handled */ }
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.filter-bar { display: flex; gap: 12px; margin-bottom: 16px; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 20px; }
</style>
