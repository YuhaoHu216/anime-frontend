<template>
  <div class="empty-state">
    <el-icon :size="48" color="#dcdfe6"><PictureFilled /></el-icon>
    <p>{{ description }}</p>
    <slot />
  </div>
</template>

<script setup>
defineProps({
  description: { type: String, default: '暂无数据' },
})
</script>

<style lang="scss" scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #909399;
  p { margin-top: 12px; font-size: 14px; }
}
</style>
