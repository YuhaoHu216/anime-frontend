<template>
  <div class="page-container">
    <h1 class="page-title">标签管理</h1>

    <div class="add-bar">
      <el-input v-model="newTagName" placeholder="输入标签名" style="width:260px" @keyup.enter="handleCreate" />
      <el-button type="primary" :disabled="!newTagName.trim()" :loading="creating" @click="handleCreate">创建标签</el-button>
    </div>

    <div v-if="tags.length > 0" class="tag-list">
      <el-tag
        v-for="tag in tags"
        :key="tag.id"
        closable
        size="large"
        @close="handleDelete(tag)"
      >
        {{ tag.name }}
      </el-tag>
    </div>
    <el-empty v-else description="暂无标签" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getTags, createTag, deleteTag } from '@/api/admin'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const tags = ref([])
const newTagName = ref('')
const creating = ref(false)

async function fetchTags() {
  try {
    const res = await getTags()
    tags.value = res.data || []
  } catch { /* handled */ }
}

async function handleCreate() {
  if (!newTagName.value.trim()) return
  creating.value = true
  try {
    await createTag(newTagName.value.trim())
    ElMessage.success('创建成功')
    newTagName.value = ''
    await fetchTags()
    await appStore.fetchTags() // 刷新全局缓存
  } catch { /* handled */ } finally {
    creating.value = false
  }
}

async function handleDelete(tag) {
  try {
    await ElMessageBox.confirm(`确定删除标签「${tag.name}」？`, '警告', { type: 'warning' })
  } catch { return }
  try {
    await deleteTag(tag.id)
    ElMessage.success('删除成功')
    await fetchTags()
    await appStore.fetchTags()
  } catch { /* handled */ }
}

onMounted(fetchTags)
</script>

<style lang="scss" scoped>
.add-bar { display: flex; gap: 12px; margin-bottom: 20px; }
.tag-list { display: flex; gap: 10px; flex-wrap: wrap; }
</style>
