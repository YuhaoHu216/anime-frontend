<template>
  <LoginGuard>
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-title">
          {{ userStore.isAdmin ? '添加动漫' : editingAnime ? '修改提交' : '提交动漫' }}
        </h1>
        <el-button v-if="!userStore.isAdmin" type="default" @click="openDrawer">
          <el-icon><Clock /></el-icon>我的提交记录
        </el-button>
      </div>

      <!-- 编辑提示条 -->
      <el-alert v-if="editingAnime" type="warning" :closable="false" show-icon class="edit-tip">
        <template #title>
          正在修改已驳回的提交「{{ editingAnime.nameCn }}」（ID: {{ editingAnime.id }}）
          <el-button size="small" text type="primary" @click="cancelEdit">取消编辑</el-button>
        </template>
      </el-alert>

      <AnimeForm
        :key="formKey"
        :initial-values="editingAnime || {}"
        :is-edit="!!editingAnime"
        :submit-text="userStore.isAdmin ? '添加' : editingAnime ? '重新提交' : '提交审核'"
        :on-submit="handleSubmit"
      />

      <!-- 提交记录抽屉 -->
      <el-drawer v-model="drawerVisible" title="我的提交记录" direction="rtl" size="700px" @open="onDrawerOpen">
        <div class="filter-bar">
          <el-radio-group v-model="reviewStatus" @change="handleStatusChange">
            <el-radio-button value="">全部</el-radio-button>
            <el-radio-button value="pending">待审核</el-radio-button>
            <el-radio-button value="approved">已通过</el-radio-button>
            <el-radio-button value="rejected">已驳回</el-radio-button>
          </el-radio-group>
        </div>

        <el-table :data="submissions" stripe v-loading="loading">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="nameCn" label="名称" min-width="120" />
          <el-table-column label="封面" width="70">
            <template #default="{ row }">
              <el-image :src="getFileUrl(row.coverUrl)" style="width:36px;height:50px;border-radius:4px" fit="cover" />
            </template>
          </el-table-column>
          <el-table-column label="审核状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.reviewStatus === 'pending' ? 'warning' : row.reviewStatus === 'approved' ? 'success' : 'danger'" size="small">
                {{ row.reviewStatus === 'pending' ? '待审核' : row.reviewStatus === 'approved' ? '已通过' : '已驳回' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="broadcastTime" label="播出时间" width="110" />
          <el-table-column prop="bangumiScore" label="评分" width="70" />
          <el-table-column prop="episode" label="集数" width="60" />
          <el-table-column label="提交时间" width="150">
            <template #default="{ row }">{{ row.createdAt || '-' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="showDetail(row)">详情</el-button>
              <el-button v-if="row.reviewStatus === 'rejected'" size="small" type="warning" @click="startEdit(row)">编辑</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-if="!loading && submissions.length === 0" description="暂无提交记录" style="margin-top:60px" />

        <div class="pagination-wrap">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="total, prev, pager, next"
            background
            small
            @current-change="p => { page = p; fetchSubmissions() }"
          />
        </div>
      </el-drawer>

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
              {{ detailRow.reviewStatus === 'pending' ? '待审核' : detailRow.reviewStatus === 'approved' ? '已通过' : '已驳回' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="审核备注">{{ detailRow.reviewComment || '-' }}</el-descriptions-item>
          <el-descriptions-item label="标签">{{ detailRow.tags?.map(t => t.name).join('、') || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detailRow.createdAt || '-' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ detailRow.updatedAt || '-' }}</el-descriptions-item>
          <el-descriptions-item label="简介" :span="2">{{ detailRow.description || '-' }}</el-descriptions-item>
        </el-descriptions>
      </el-dialog>
    </div>
  </LoginGuard>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Clock } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { addAnime, submitAnime, getMySubmissions } from '@/api/anime'
import { getFileUrl } from '@/api/file'
import { useUserStore } from '@/stores/user'
import AnimeForm from '@/components/anime/AnimeForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const router = useRouter()
const userStore = useUserStore()

const formKey = ref(0)
const editingAnime = ref(null)

function startEdit(row) {
  editingAnime.value = {
    id: row.id,
    nameCn: row.nameCn,
    nameJp: row.nameJp,
    broadcastTime: row.broadcastTime,
    bangumiScore: row.bangumiScore,
    episode: row.episode,
    officialWebsite: row.officialWebsite,
    bangumiUrl: row.bangumiUrl,
    description: row.description,
    coverUrl: row.coverUrl,
    tagIds: row.tags?.map(t => t.id) || [],
  }
  formKey.value++
}

function cancelEdit() {
  editingAnime.value = null
  formKey.value++
}

async function handleSubmit(data) {
  if (userStore.isAdmin) {
    await addAnime(data)
    router.push('/anime')
  } else {
    await submitAnime(data)
    ElMessage.success(editingAnime.value ? '重新提交成功，等待管理员审核' : '提交成功，等待管理员审核')
    editingAnime.value = null
    formKey.value++
    fetchSubmissions()
  }
}

// 提交记录
const drawerVisible = ref(false)
const loading = ref(false)
const submissions = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const reviewStatus = ref('')

const detailVisible = ref(false)
const detailRow = ref(null)

function openDrawer() {
  drawerVisible.value = true
}

function onDrawerOpen() {
  if (submissions.value.length === 0) fetchSubmissions()
}

function showDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

async function fetchSubmissions() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (reviewStatus.value) params.reviewStatus = reviewStatus.value
    const res = await getMySubmissions(params)
    submissions.value = res.data?.rows || []
    total.value = res.data?.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function handleStatusChange() { page.value = 1; fetchSubmissions() }

onMounted(() => {
  if (!userStore.isAdmin) fetchSubmissions()
})
</script>

<style lang="scss" scoped>
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.page-header .page-title { margin-bottom: 0; }
.edit-tip { margin-bottom: 16px; }
.filter-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 20px; }
</style>
