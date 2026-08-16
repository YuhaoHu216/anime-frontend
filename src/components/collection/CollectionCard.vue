<template>
  <div class="collection-card" @click="$router.push(`/collections/${collection.id}`)">
    <div class="card-body">
      <h3 class="card-name">{{ collection.name }}</h3>
      <p v-if="collection.description" class="card-desc">{{ collection.description }}</p>
      <div class="card-meta">
        <span>{{ collection.itemCount ?? 0 }} 部动漫</span>
        <el-tag v-if="collection.isPublic" size="small" type="success">公开</el-tag>
        <el-tag v-else size="small" type="info">私密</el-tag>
      </div>
    </div>
    <div v-if="!collection.isDefault" class="card-actions" @click.stop>
      <el-button text type="primary" @click="$emit('edit', collection)">编辑</el-button>
      <el-button text type="danger" @click="$emit('delete', collection)">删除</el-button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  collection: { type: Object, required: true },
})

defineEmits(['edit', 'delete'])
</script>

<style lang="scss" scoped>
.collection-card {
  background: #fff;
  border-radius: 14px;
  padding: 20px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;
  display: flex;
  justify-content: space-between;
  align-items: center;
  &:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1); }
}
.card-name { font-size: 17px; font-weight: 600; color: #5c4b55; }
.card-desc { font-size: 13px; color: #b79b8f; margin-top: 4px; }
.card-meta { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 13px; color: #9a8477; }
.card-actions { display: flex; gap: 4px; }
</style>
