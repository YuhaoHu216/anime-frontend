<template>
  <div class="page-container">
    <h1 class="page-title">标签管理</h1>

    <div class="add-bar">
      <el-input v-model="newTagName" placeholder="输入标签名" style="width:260px" @keyup.enter="handleCreate" />
      <el-button type="primary" :disabled="!newTagName.trim()" :loading="creating" @click="handleCreate">创建标签</el-button>
    </div>

    <div v-if="groups.length > 0" class="tag-content">
      <div class="tag-groups">
        <section
          v-for="group in groups"
          :id="`tag-letter-${group.letter}`"
          :key="group.letter"
          class="tag-group"
        >
          <h2 class="tag-group-title">{{ group.letter }}</h2>
          <div class="tag-list">
            <el-tag
              v-for="tag in group.tags"
              :key="tag.id"
              closable
              size="large"
              @close="handleDelete(tag)"
            >
              {{ tag.name }}
            </el-tag>
          </div>
        </section>
      </div>

      <AlphabetNav
        class="tag-nav"
        :letters="letters"
        :active="activeLetter"
        @select="handleSelectLetter"
      />
    </div>
    <el-empty v-else description="暂无标签" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getTags, createTag, deleteTag } from '@/api/admin'
import { useAppStore } from '@/stores/app'
import { groupTagsByInitial } from '@/utils/tags'
import AlphabetNav from '@/components/common/AlphabetNav.vue'

const appStore = useAppStore()
const tags = ref([])
const newTagName = ref('')
const creating = ref(false)
const activeLetter = ref('')

const groups = computed(() => groupTagsByInitial(tags.value))
const letters = computed(() => groups.value.map(g => g.letter))

async function fetchTags() {
  try {
    const res = await getTags()
    tags.value = res.data || []
  } catch { /* handled */ }
}

function handleSelectLetter(letter) {
  activeLetter.value = letter
  document.getElementById(`tag-letter-${letter}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

.tag-content {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.tag-groups {
  flex: 1;
  min-width: 0;
}

.tag-nav {
  position: sticky;
  top: 80px;
  flex-shrink: 0;
}

.tag-group {
  margin-bottom: 20px;

  &:target {
    scroll-margin-top: 80px;
  }
}

.tag-group-title {
  font-size: 20px;
  font-weight: 600;
  color: #ff8a5c;
  margin: 0 0 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid #f5ede5;
}

.tag-list { display: flex; gap: 10px; flex-wrap: wrap; }
</style>
