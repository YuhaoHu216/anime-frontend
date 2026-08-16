<template>
  <el-container class="app-layout">
    <!-- 桌面端侧边栏 -->
    <el-aside :width="sidebarWidth" class="aside-desktop">
      <AppSidebar :collapsed="appStore.sidebarCollapsed" />
    </el-aside>

    <!-- 移动端抽屉 -->
    <el-drawer
      v-model="appStore.mobileDrawerVisible"
      direction="ltr"
      :size="260"
      :with-header="false"
      class="mobile-drawer"
    >
      <AppSidebar :collapsed="false" />
    </el-drawer>

    <el-container class="main-container">
      <AppHeader
        :collapsed="appStore.sidebarCollapsed"
        @toggle-sidebar="handleToggle"
      />
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'

const appStore = useAppStore()

const sidebarWidth = computed(() =>
  appStore.sidebarCollapsed ? '64px' : '260px'
)

function handleToggle() {
  const isMobile = window.innerWidth < 768
  if (isMobile) {
    appStore.setMobileDrawer(!appStore.mobileDrawerVisible)
  } else {
    appStore.toggleSidebar()
  }
}

onMounted(() => {
  // 预加载标签数据
  appStore.fetchTags().catch(() => {})
})
</script>

<style lang="scss" scoped>
.app-layout { height: 100vh; }

.aside-desktop {
  background: #fff8f3;
  border-right: 1px solid #f5e6dc;
  transition: width 0.3s;
  overflow: hidden;

  @media (max-width: 768px) { display: none; }
}

.main-container { flex-direction: column; }

.main-content {
  background: #fff6f1;
  overflow-y: auto;
  padding: 0;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
