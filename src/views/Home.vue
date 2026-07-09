<template>
  <div class="page-container home-placeholder">
    <el-empty description="首页功能开发中，敬请期待后续更新" :image-size="160">
      <template #image>
        <el-icon :size="100" color="#909399"><Clock /></el-icon>
      </template>
    </el-empty>
  </div>
</template>

<script setup>
import { Clock } from '@element-plus/icons-vue'
</script>

<style lang="scss" scoped>
.home-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}
</style>
