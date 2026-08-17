<template>
  <el-header class="app-header">
    <div class="header-left">
      <el-icon class="menu-toggler" :size="22" @click="$emit('toggle-sidebar')">
        <Expand v-if="collapsed" />
        <Fold v-else />
      </el-icon>
      <router-link to="/home" class="header-logo">
        <span class="logo-text">动漫追番</span>
      </router-link>
    </div>

    <div class="header-right">
      <template v-if="userStore.isLoggedIn">
        <el-dropdown trigger="click" @command="handleCommand">
          <span class="user-info">
            <el-avatar :size="32" :src="getFileUrl(userStore.userInfo?.avatarUrl)" icon="UserFilled" />
            <span class="username">{{ userStore.userInfo?.username || '用户' }}</span>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon><User /></el-icon>个人中心
              </el-dropdown-item>
              <template v-if="userStore.isAdmin">
                <el-dropdown-item divided command="reviews">
                  <el-icon><Checked /></el-icon>审核管理
                </el-dropdown-item>
                <el-dropdown-item command="tags">
                  <el-icon><CollectionTag /></el-icon>标签管理
                </el-dropdown-item>
              </template>
              <el-dropdown-item divided command="logout">
                <el-icon><SwitchButton /></el-icon>退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </template>
      <template v-else>
        <el-button text @click="$router.push('/login')">登录</el-button>
        <el-button type="primary" size="small" @click="$router.push('/register')">注册</el-button>
      </template>
    </div>
  </el-header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getFileUrl } from '@/api/file'

defineProps({
  collapsed: Boolean,
})

defineEmits(['toggle-sidebar'])

const router = useRouter()
const userStore = useUserStore()

async function handleCommand(cmd) {
  if (cmd === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' })
    } catch {
      return
    }
    userStore.logout()
    router.push('/home')
  } else if (cmd === 'profile') {
    router.push('/profile')
  } else if (cmd === 'reviews') {
    router.push('/admin/reviews')
  } else if (cmd === 'tags') {
    router.push('/admin/tags')
  }
}
</script>

<style lang="scss" scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  background: #fff;
  border-bottom: 1px solid #f5e6dc;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.header-left { display: flex; align-items: center; gap: 12px; }

.menu-toggler {
  cursor: pointer;
  color: #9a8477;
  &:hover { color: #ff8a5c; }
}

.header-logo { display: flex; align-items: center; gap: 8px; }

.logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #ff8a5c;
  letter-spacing: 1px;
}

.header-right { display: flex; align-items: center; gap: 8px; }

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;

  &:hover { background: #fff0e5; }
}

.username {
  font-size: 14px;
  color: #5c4b55;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .username { display: none; }
}
</style>
