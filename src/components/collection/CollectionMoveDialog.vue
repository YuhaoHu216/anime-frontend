<template>
  <el-dialog :model-value="true" title="移动到其他收藏夹" width="400px" @close="$emit('close')">
    <el-select v-model="targetId" placeholder="选择目标收藏夹" style="width:100%">
      <el-option
        v-for="col in collections"
        :key="col.id"
        :label="col.name"
        :value="col.id"
        :disabled="col.id === fromId"
      />
    </el-select>
    <template #footer>
      <el-button @click="$emit('close')">取消</el-button>
      <el-button type="primary" :disabled="!targetId" :loading="moving" @click="handleMove">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { moveAnime } from '@/api/collection'

const props = defineProps({
  animeId: { type: Number, required: true },
  fromId: { type: Number, required: true },
  collections: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'moved'])
const targetId = ref(null)
const moving = ref(false)

async function handleMove() {
  moving.value = true
  try {
    await moveAnime(props.animeId, props.fromId, targetId.value)
    ElMessage.success('移动成功')
    emit('moved')
  } catch { /* handled */ } finally {
    moving.value = false
  }
}
</script>
