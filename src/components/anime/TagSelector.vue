<template>
  <div class="tag-selector">
    <div class="trigger" @click="open">
      <el-tag
        v-for="tag in selectedTags"
        :key="tag.id"
        size="small"
        closable
        @close.stop="removeSelected(tag.id)"
      >
        {{ tag.name }}
      </el-tag>
      <span v-if="selectedTags.length === 0" class="placeholder">选择标签</span>
    </div>

    <el-dialog v-model="dialogVisible" title="选择标签" width="640px" append-to-body>
      <el-input v-model="keyword" placeholder="搜索标签，输入新名称按回车创建" clearable />

      <div v-if="canCreate" class="create-hint">
        <span>未找到「{{ keyword.trim() }}」</span>
        <el-button type="primary" size="small" :loading="creating" @click="handleCreate">
          创建并选中
        </el-button>
      </div>

      <div v-if="groups.length > 0" class="selector-body">
        <AlphabetNav
          class="selector-nav"
          direction="horizontal"
          :letters="letters"
          :active="activeLetter"
          @select="handleSelectLetter"
        />
        <div ref="groupsRef" class="selector-groups">
          <section
            v-for="group in groups"
            :id="`selector-letter-${group.letter}`"
            :key="group.letter"
            class="selector-group"
          >
            <h3 class="selector-group-title">{{ group.letter }}</h3>
            <div class="tag-grid">
              <span
                v-for="tag in group.tags"
                :key="tag.id"
                :class="['tag-item', { selected: selected.includes(tag.id) }]"
                @click="toggle(tag.id)"
              >
                {{ tag.name }}
              </span>
            </div>
          </section>
        </div>
      </div>
      <el-empty v-else description="暂无标签" :image-size="80" />

      <template #footer>
        <div class="dialog-footer">
          <span class="footer-count">已选 {{ selected.length }} 个标签</span>
          <div>
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="confirm">确定</el-button>
          </div>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { createTag } from '@/api/admin'
import { useAppStore } from '@/stores/app'
import { groupTagsByInitial } from '@/utils/tags'
import AlphabetNav from '@/components/common/AlphabetNav.vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:modelValue'])

const appStore = useAppStore()

const dialogVisible = ref(false)
const keyword = ref('')
const creating = ref(false)
const activeLetter = ref('')
const groupsRef = ref(null)
// 弹窗内的选中草稿，确定后才回写
const selected = ref([])

const selectedTags = computed(() => {
  const map = new Map(appStore.tags.map(t => [t.id, t]))
  return (props.modelValue || []).map(id => map.get(id)).filter(Boolean)
})

const filteredTags = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return appStore.tags
  return appStore.tags.filter(t => String(t.name || '').toLowerCase().includes(kw))
})

const groups = computed(() => groupTagsByInitial(filteredTags.value))
const letters = computed(() => groups.value.map(g => g.letter))

// 输入了不存在的名称时显示创建入口
const canCreate = computed(() => {
  const kw = keyword.value.trim()
  if (!kw) return false
  return !appStore.tags.some(t => t.name === kw)
})

function open() {
  selected.value = [...(props.modelValue || [])]
  keyword.value = ''
  activeLetter.value = ''
  dialogVisible.value = true
}

function removeSelected(id) {
  emit('update:modelValue', (props.modelValue || []).filter(i => i !== id))
}

function toggle(id) {
  const idx = selected.value.indexOf(id)
  if (idx >= 0) selected.value.splice(idx, 1)
  else selected.value.push(id)
}

function handleSelectLetter(letter) {
  activeLetter.value = letter
  const el = groupsRef.value?.querySelector(`#selector-letter-${letter}`)
  if (el && groupsRef.value) {
    groupsRef.value.scrollTo({ top: el.offsetTop, behavior: 'smooth' })
  }
}

async function handleCreate() {
  const name = keyword.value.trim()
  if (!name) return
  creating.value = true
  try {
    const res = await createTag(name)
    const newTag = res.data
    await appStore.fetchTags()
    if (newTag && newTag.id != null && !selected.value.includes(newTag.id)) {
      selected.value.push(newTag.id)
    }
    keyword.value = ''
    ElMessage.success('标签已创建并选中')
  } catch { /* handled */ } finally {
    creating.value = false
  }
}

function confirm() {
  emit('update:modelValue', [...selected.value])
  dialogVisible.value = false
}

// 弹窗打开期间，回车可直接确定（输入创建名时则创建）
function onKeydown(e) {
  if (e.key !== 'Enter' || !dialogVisible.value) return
  e.preventDefault()
  if (canCreate.value) handleCreate()
  else confirm()
}

watch(dialogVisible, (v) => {
  if (v) document.addEventListener('keydown', onKeydown)
  else document.removeEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style lang="scss" scoped>
.tag-selector {
  width: 100%;
}

.trigger {
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  cursor: pointer;
  transition: border-color 0.2s;

  &:hover {
    border-color: #ff8a5c;
  }
}

.placeholder {
  color: #a8abb2;
  font-size: 14px;
}

.create-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 8px 12px;
  background: #fff8f3;
  border-radius: 4px;
  font-size: 13px;
  color: #9a8477;
}

.selector-body {
  margin-top: 12px;
}

.selector-nav {
  margin-bottom: 8px;
}

.selector-groups {
  position: relative;
  overflow-y: auto;
  max-height: 320px;
  padding-right: 4px;
}

.selector-group {
  margin-bottom: 14px;
}

.selector-group-title {
  font-size: 16px;
  font-weight: 600;
  color: #ff8a5c;
  margin: 0 0 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid #f5ede5;
}

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  padding: 4px 12px;
  border: 1px solid #ffd3ae;
  border-radius: 14px;
  font-size: 13px;
  color: #9a8477;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #ff8a5c;
    color: #ff8a5c;
  }

  &.selected {
    background: #ff8a5c;
    border-color: #ff8a5c;
    color: #fff;
  }
}

.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.footer-count {
  font-size: 13px;
  color: #9a8477;
}
</style>
