<template>
  <div class="search-bar">
    <el-input
      v-model="localName"
      placeholder="搜索动漫名称..."
      :prefix-icon="Search"
      clearable
      size="large"
      class="search-input"
      @keyup.enter="emitSearch"
      @clear="emitSearch"
    />
    <el-select v-model="localTagId" placeholder="标签筛选" clearable class="tag-select" @change="emitSearch">
      <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.id" />
    </el-select>
    <el-button type="primary" :icon="Search" @click="emitSearch">搜索</el-button>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'

const props = defineProps({
  name: String,
  tagId: [Number, String],
  tags: { type: Array, default: () => [] },
})

const emit = defineEmits(['search'])

const localName = ref(props.name || '')
const localTagId = ref(props.tagId || '')

watch(() => props.name, (v) => { localName.value = v || '' })
watch(() => props.tagId, (v) => { localTagId.value = v || '' })

function emitSearch() {
  emit('search', {
    name: localName.value || undefined,
    tagId: localTagId.value || undefined,
  })
}
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.search-input {
  flex: 1;
  min-width: 0;
}

.tag-select {
  width: 160px;
  flex-shrink: 0;
}

.search-bar .el-button {
  flex-shrink: 0;
}
</style>
