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
    <el-select v-model="localState" placeholder="播出状态" clearable @change="emitSearch">
      <el-option label="连载中" value="airing" />
      <el-option label="已完结" value="finished" />
      <el-option label="未开播" value="upcoming" />
    </el-select>
    <el-select v-model="localTagId" placeholder="标签筛选" clearable @change="emitSearch">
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
  state: String,
  tagId: [Number, String],
  tags: { type: Array, default: () => [] },
})

const emit = defineEmits(['search'])

const localName = ref(props.name || '')
const localState = ref(props.state || '')
const localTagId = ref(props.tagId || '')

watch(() => props.name, (v) => { localName.value = v || '' })
watch(() => props.state, (v) => { localState.value = v || '' })
watch(() => props.tagId, (v) => { localTagId.value = v || '' })

function emitSearch() {
  emit('search', {
    name: localName.value || undefined,
    state: localState.value || undefined,
    tagId: localTagId.value || undefined,
  })
}
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.search-input {
  flex: 1;
  min-width: 200px;
}
</style>
