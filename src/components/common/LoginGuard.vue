<template>
  <div v-if="userStore.isLoggedIn">
    <slot />
  </div>
  <div v-else class="login-guard">
    <div class="login-guard-card">
      <el-icon :size="64" color="#c0c4cc"><UserFilled /></el-icon>
      <p class="login-guard-text">请登录后查看此内容</p>
      <el-button type="primary" size="large" @click="handleLogin">去登录</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

function handleLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}
</script>

<style lang="scss" scoped>
.login-guard {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 20px;
}

.login-guard-card {
  text-align: center;
  background: #fff;
  border-radius: 12px;
  padding: 48px 64px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.login-guard-text {
  margin: 16px 0 24px;
  font-size: 16px;
  color: #909399;
}
</style>
