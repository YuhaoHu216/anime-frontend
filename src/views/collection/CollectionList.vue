<template>
  <LoginGuard>
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-title">我的收藏</h1>
        <el-button type="primary" @click="showCreate = true">
          <el-icon><Plus /></el-icon>新建收藏夹
        </el-button>
      </div>

    <div v-if="loading" v-loading="loading" style="min-height:200px" />
    <template v-else>
      <div v-if="list.length > 0" class="collection-list">
        <CollectionCard
          v-for="col in list"
          :key="col.id"
          :collection="col"
          @edit="handleEdit(col)"
          @delete="handleDelete(col)"
        />
      </div>
      <el-empty v-else description="暂无收藏夹" />
    </template>

    <CollectionForm
      v-if="showCreate"
      :on-submit="handleCreate"
      @close="showCreate = false"
    />
    <CollectionForm
      v-if="showEdit"
      :is-edit="true"
      :initial-values="editingCol"
      :on-submit="handleUpdate"
      @close="showEdit = false"
    />
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCollections, createCollection, updateCollection, deleteCollection } from '@/api/collection'
import CollectionCard from '@/components/collection/CollectionCard.vue'
import CollectionForm from '@/components/collection/CollectionForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const loading = ref(false)
const list = ref([])
const showCreate = ref(false)
const showEdit = ref(false)
const editingCol = ref({})

async function fetchData() {
  loading.value = true
  try {
    const res = await getCollections()
    list.value = res.data || []
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

async function handleCreate(data) {
  await createCollection(data)
  fetchData()
}

async function handleEdit(col) {
  editingCol.value = { ...col }
  showEdit.value = true
}

async function handleUpdate(data) {
  await updateCollection(data)
  showEdit.value = false
  fetchData()
}

async function handleDelete(col) {
  try {
    await ElMessageBox.confirm(`确定删除收藏夹「${col.name}」吗？`, '警告', { type: 'warning' })
  } catch { return }
  try {
    await deleteCollection(col.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch { /* handled */ }
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.collection-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
