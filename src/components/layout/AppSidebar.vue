<template>
  <el-menu
    :default-active="activeMenu"
    :collapse="collapsed"
    :router="true"
    class="app-sidebar"
    background-color="#FFF8F3"
    text-color="#9A8477"
    active-text-color="#FF8A5C"
  >
    <el-menu-item index="/home">
      <el-icon><HomeFilled /></el-icon>
      <span>首页</span>
    </el-menu-item>

    <el-menu-item index="/anime">
      <el-icon><VideoPlay /></el-icon>
      <span>动漫浏览</span>
    </el-menu-item>

    <el-menu-item index="/anime/submit">
      <el-icon><Plus /></el-icon>
      <span>{{ userStore.isAdmin ? '添加动漫' : '提交动漫' }}</span>
    </el-menu-item>

    <el-menu-item index="/collections">
      <el-icon><Star /></el-icon>
      <span>我的收藏</span>
    </el-menu-item>

    <el-menu-item index="/watch">
      <el-icon><Timer /></el-icon>
      <span>追番记录</span>
    </el-menu-item>

    <el-menu-item index="/watch/calendar">
      <el-icon><Calendar /></el-icon>
      <span>追番日历</span>
    </el-menu-item>

    <template v-if="userStore.isAdmin">
      <el-divider class="menu-divider" />
      <el-menu-item index="/admin/reviews">
        <el-icon><Checked /></el-icon>
        <span>审核管理</span>
      </el-menu-item>
      <el-menu-item index="/admin/tags">
        <el-icon><CollectionTag /></el-icon>
        <span>标签管理</span>
      </el-menu-item>
    </template>
  </el-menu>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'

defineProps({
  collapsed: Boolean,
})

const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => {
  const { path } = route
  if (path.startsWith('/anime')) return '/anime'
  if (path.startsWith('/collections')) return '/collections'
  if (path.startsWith('/watch/calendar')) return '/watch/calendar'
  if (path.startsWith('/watch')) return '/watch'
  if (path.startsWith('/admin/reviews')) return '/admin/reviews'
  if (path.startsWith('/admin/tags')) return '/admin/tags'
  return path
})
</script>

<style lang="scss" scoped>
.app-sidebar {
  height: 100%;
  border-right: none;

  &:not(.el-menu--collapse) { width: 260px; }

  :deep(.el-menu-item) {
    color: #9a8477;
    border-radius: 10px;

    &:hover {
      background: #fff0e5;
      color: #ff8a5c;
    }

    &.is-active {
      background: #ffe8da;
      color: #ff8a5c;
      font-weight: 600;
    }
  }
}

.menu-divider {
  margin: 8px 20px;
  border-color: #f5e6dc;
}
</style>
