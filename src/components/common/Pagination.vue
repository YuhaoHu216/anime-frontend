<template>
  <div class="common-pagination">
    <el-pagination
      :current-page="currentPage"
      :page-size="pageSize"
      :total="total"
      :layout="layout"
      background
      @current-change="$emit('change', $event)"
    />
  </div>
</template>

<script setup>
defineProps({
  currentPage: { type: Number, default: 1 },
  pageSize: { type: Number, default: 20 },
  total: { type: Number, default: 0 },
  layout: { type: String, default: 'total, prev, pager, next' },
})

defineEmits(['change'])
</script>

<style lang="scss" scoped>
.common-pagination {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
