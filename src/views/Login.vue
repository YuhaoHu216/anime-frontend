<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="login-title">动漫追番</h1>
      <p class="login-subtitle">登录你的账号</p>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="0" size="large">
        <el-form-item prop="account">
          <el-input v-model="form.account" placeholder="请输入账号" prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password prefix-icon="Lock" @keyup.enter="handleLogin" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" class="login-btn" @click="handleLogin">
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-button class="skip-btn" @click="handleSkip">先不登录，直接进入</el-button>
        </el-form-item>
      </el-form>
      <p class="login-link">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { login } from '@/api/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  account: '',
  password: '',
})

const rules = {
  account: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

function handleSkip() {
  router.push('/home')
}

async function handleLogin() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await login(form.account, form.password)
    const token = res.data
    userStore.setToken(token)
    await userStore.fetchUserInfo()
    const redirect = route.query.redirect || '/home'
    router.push(redirect)
    ElMessage.success('登录成功')
  } catch {
    // 错误已在拦截器处理
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #ffe3c9 0%, #ffd3ae 100%);
  padding: 20px;
}

.login-card {
  width: 400px;
  max-width: 100%;
  background: #fff;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.login-title {
  text-align: center;
  font-size: 28px;
  font-weight: 700;
  color: #5c4b55;
  margin-bottom: 8px;
}

.login-subtitle {
  text-align: center;
  color: #9a8477;
  margin-bottom: 32px;
  font-size: 14px;
}

.login-btn {
  width: 100%;
}

.skip-btn {
  width: 100%;
}

.login-link {
  text-align: center;
  font-size: 14px;
  color: #9a8477;

  a {
    color: #ff8a5c;
    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
