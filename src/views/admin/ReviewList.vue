<template>
  <div class="page-container">
    <h1 class="page-title">审核管理</h1>

    <div class="filter-bar">
      <el-radio-group v-model="reviewStatus" @change="handleStatusChange">
        <el-radio-button value="">全部</el-radio-button>
        <el-radio-button value="pending">待审核</el-radio-button>
        <el-radio-button value="approved">已通过</el-radio-button>
        <el-radio-button value="rejected">已驳回</el-radio-button>
      </el-radio-group>
      <el-input v-model="searchName" placeholder="搜索动漫名称..." clearable style="width:260px" @keyup.enter="handleSearch" />
      <el-button type="primary" @click="handleSearch">搜索</el-button>
    </div>

    <el-table :data="list" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="nameCn" label="名称" min-width="150" />
      <el-table-column label="封面" width="80">
        <template #default="{ row }">
          <el-image :src="getFileUrl(row.coverUrl)" style="width:40px;height:56px;border-radius:4px" fit="cover" />
        </template>
      </el-table-column>
      <el-table-column label="审核状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.reviewStatus === 'pending' ? 'warning' : row.reviewStatus === 'approved' ? 'success' : 'danger'" size="small">
            {{ row.reviewStatus === 'pending' ? '待审核' : row.reviewStatus === 'approved' ? '已通过' : '已驳回' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="broadcastTime" label="播出时间" width="120" />
      <el-table-column prop="bangumiScore" label="评分" width="80" />
      <el-table-column prop="episode" label="集数" width="80" />
      <el-table-column prop="submittedBy" label="提交人ID" width="100" />
      <el-table-column label="提交时间" width="160">
        <template #default="{ row }">{{ row.createdAt || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="primary" @click="showDetail(row)">详情</el-button>
          <template v-if="row.reviewStatus === 'pending'">
            <el-button size="small" type="success" @click="handleReview(row, 'approved')">通过</el-button>
            <el-button size="small" type="danger" @click="handleReject(row)">驳回</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && list.length === 0" description="暂无记录" />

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

    <!-- 驳回弹窗 -->
    <el-dialog v-model="rejectVisible" title="驳回理由" width="400px">
      <el-input v-model="rejectComment" type="textarea" :rows="3" placeholder="填写驳回原因" />
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" :loading="reviewing" @click="doReject">驳回</el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="提交详情" width="600px">
      <el-descriptions v-if="detailRow" :column="2" border size="large">
        <el-descriptions-item label="ID">{{ detailRow.id }}</el-descriptions-item>
        <el-descriptions-item label="中文名">{{ detailRow.nameCn }}</el-descriptions-item>
        <el-descriptions-item label="日文名">{{ detailRow.nameJp || '-' }}</el-descriptions-item>
        <el-descriptions-item label="播出时间">{{ detailRow.broadcastTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="评分">{{ detailRow.bangumiScore || '-' }}</el-descriptions-item>
        <el-descriptions-item label="集数">{{ detailRow.episode ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="封面">
          <el-image v-if="detailRow.coverUrl" :src="getFileUrl(detailRow.coverUrl)" style="width:60px;height:84px;border-radius:4px" fit="cover" />
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="审核状态">
          <el-tag :type="detailRow.reviewStatus === 'pending' ? 'warning' : detailRow.reviewStatus === 'approved' ? 'success' : 'danger'">
            {{ detailRow.reviewStatus }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="官网">{{ detailRow.officialWebsite || '-' }}</el-descriptions-item>
        <el-descriptions-item label="提交人ID">{{ detailRow.submittedBy ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="标签">{{ detailRow.tags?.map(t => t.name).join('、') || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ detailRow.createdAt || '-' }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ detailRow.updatedAt || '-' }}</el-descriptions-item>
        <el-descriptions-item label="简介" :span="2">{{ detailRow.description || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getReviews, reviewAnime } from '@/api/admin'
import { getFileUrl } from '@/api/file'

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const searchName = ref('')
const reviewStatus = ref('pending')

const rejectVisible = ref(false)
const rejectComment = ref('')
const reviewingId = ref(null)
const reviewing = ref(false)

const detailVisible = ref(false)
const detailRow = ref(null)

function showDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchName.value) params.name = searchName.value
    if (reviewStatus.value) params.reviewStatus = reviewStatus.value
    const res = await getReviews(params)
    list.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function handleSearch() { page.value = 1; fetchData() }

function handleStatusChange() { page.value = 1; fetchData() }

async function handleReview(row, status) {
  try {
    await ElMessageBox.confirm(`确定${status === 'approved' ? '通过' : '驳回'}「${row.nameCn}」？`, '审核确认', { type: 'warning' })
  } catch { return }
  try {
    await reviewAnime(row.id, status)
    ElMessage.success('操作成功')
    fetchData()
  } catch { /* handled */ }
}

function handleReject(row) {
  reviewingId.value = row.id
  rejectComment.value = ''
  rejectVisible.value = true
}

async function doReject() {
  reviewing.value = true
  try {
    await reviewAnime(reviewingId.value, 'rejected', rejectComment.value)
    ElMessage.success('已驳回')
    rejectVisible.value = false
    fetchData()
  } catch { /* handled */ } finally {
    reviewing.value = false
  }
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.filter-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 20px; }
</style>
