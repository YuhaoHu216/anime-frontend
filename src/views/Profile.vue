<template>
  <LoginGuard>
    <div class="page-container">
    <h1 class="page-title">个人中心</h1>

    <el-card class="profile-card">
      <template #header><span>基本资料</span></template>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="头像">
          <el-avatar :size="80" :src="userStore.userInfo?.avatarUrl" icon="UserFilled" />
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item label="账号">
          <el-input :model-value="userStore.userInfo?.account" disabled />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="手机号" prop="phoneNumber">
          <el-input v-model="form.phoneNumber" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="profile-card">
      <template #header><span>修改密码</span></template>
      <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="100px">
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="warning" :loading="changing" @click="handleChangePwd">修改密码</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="profile-card">
      <template #header><span>隐私设置</span></template>
      <el-form label-width="120px">
        <el-form-item label="个人信息公开">
          <el-switch v-model="privacy.profilePublic" />
        </el-form-item>
        <el-form-item label="收藏夹公开">
          <el-switch v-model="privacy.collectionPublic" />
        </el-form-item>
        <el-form-item label="追番记录公开">
          <el-switch v-model="privacy.watchPublic" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="privacySaving" @click="handleSavePrivacy">保存隐私设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="profile-card">
      <template #header><span>分享我的主页</span></template>
      <p class="share-tip">开启上方隐私开关后，他人可通过以下链接访问你的公开信息</p>
      <div class="share-link-row">
        <el-input :model-value="shareLink" readonly />
        <el-button type="primary" @click="handleCopyLink">复制链接</el-button>
      </div>
    </el-card>
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { updateProfile, changePassword, getPrivacy, updatePrivacy } from '@/api/user'
import LoginGuard from '@/components/common/LoginGuard.vue'

const userStore = useUserStore()
const saving = ref(false)
const changing = ref(false)

const formRef = ref(null)
const pwdFormRef = ref(null)

const form = reactive({
  username: '',
  email: '',
  phoneNumber: '',
})

watch(() => userStore.userInfo, (info) => {
  if (info) {
    form.username = info.username || ''
    form.email = info.email || ''
    form.phoneNumber = info.phoneNumber || ''
  }
}, { immediate: true })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const validateConfirm = (rule, value, callback) => {
  if (value !== pwdForm.newPassword) {
    callback(new Error('两次密码不一致'))
  } else {
    callback()
  }
}

const pwdRules = {
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
}

// 隐私设置
const privacy = reactive({
  profilePublic: false,
  collectionPublic: false,
  watchPublic: false,
})
const privacySaving = ref(false)

const shareLink = computed(() => `${window.location.origin}/share/${userStore.userInfo?.account || ''}`)

async function loadPrivacy() {
  try {
    const res = await getPrivacy()
    privacy.profilePublic = res.data.profilePublic ?? false
    privacy.collectionPublic = res.data.collectionPublic ?? false
    privacy.watchPublic = res.data.watchPublic ?? false
  } catch { /* handled */ }
}

async function handleSavePrivacy() {
  privacySaving.value = true
  try {
    await updatePrivacy({ ...privacy })
    ElMessage.success('隐私设置已保存')
  } catch { /* handled */ } finally {
    privacySaving.value = false
  }
}

async function handleCopyLink() {
  try {
    await navigator.clipboard.writeText(shareLink.value)
    ElMessage.success('链接已复制')
  } catch {
    ElMessage.error('复制失败，请手动复制')
  }
}

async function handleSave() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    await updateProfile({ ...form })
    await userStore.fetchUserInfo()
    ElMessage.success('保存成功')
  } catch { /* handled */ } finally {
    saving.value = false
  }
}

async function handleChangePwd() {
  const valid = await pwdFormRef.value.validate().catch(() => false)
  if (!valid) return
  changing.value = true
  try {
    await changePassword(pwdForm.oldPassword, pwdForm.newPassword)
    ElMessage.success('密码修改成功，请重新登录')
    pwdForm.oldPassword = ''
    pwdForm.newPassword = ''
    pwdForm.confirmPassword = ''
    userStore.logout()
    window.location.href = '/home'
  } catch { /* handled */ } finally {
    changing.value = false
  }
}

onMounted(loadPrivacy)
</script>

<style lang="scss" scoped>
.profile-card {
  max-width: 600px;
  margin-bottom: 20px;
}

.share-tip {
  margin: 0 0 12px;
  font-size: 13px;
  color: #9a8477;
}

.share-link-row {
  display: flex;
  gap: 8px;
}
</style>
