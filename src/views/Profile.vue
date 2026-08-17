
<template>
  <LoginGuard>
    <div class="page-container">
    <h1 class="page-title">个人中心</h1>

    <el-card class="profile-card">
      <template #header><span>基本资料</span></template>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="头像">
          <el-upload
            class="avatar-uploader"
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*"
            :on-change="handleAvatarChange"
          >
            <div class="avatar-wrap">
              <el-avatar :size="80" :src="avatarDisplay" icon="UserFilled" />
              <div class="avatar-mask">
                <el-icon><Camera /></el-icon>
                <span>更换头像</span>
              </div>
            </div>
          </el-upload>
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

    <!-- 头像裁剪对话框 -->
    <el-dialog v-model="cropVisible" title="裁剪头像" width="440px" append-to-body>
      <div class="cropper-box">
        <VueCropper
          ref="cropperRef"
          :img="cropImg"
          :fixed="true"
          :fixed-number="[1, 1]"
          :auto-crop="true"
          :auto-crop-width="280"
          :auto-crop-height="280"
          :center-box="true"
          :output-size="256"
          :output-type="'blob'"
        />
      </div>
      <p class="crop-tip">拖动灰色区域移动图片，拖动圆框调整取景位置</p>
      <template #footer>
        <el-button @click="cropVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleCropConfirm">确定</el-button>
      </template>
    </el-dialog>
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { updateProfile, changePassword, getPrivacy, updatePrivacy } from '@/api/user'
import { uploadFile, getFileUrl } from '@/api/file'
import { VueCropper } from 'vue-cropper'
import 'vue-cropper/dist/index.css'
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

// 头像裁剪上传：选图 → 缩放/移动取景 → 确认后上传并保存
const cropVisible = ref(false)
const cropImg = ref('')
const cropperRef = ref(null)
const uploading = ref(false)

const avatarDisplay = computed(() => getFileUrl(userStore.userInfo?.avatarUrl))

function handleAvatarChange(uploadFileObj) {
  const file = uploadFileObj.raw || uploadFileObj
  if (!file || !file.type?.startsWith('image/')) {
    ElMessage.error('请选择图片文件')
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    cropImg.value = e.target.result
    cropVisible.value = true
  }
  reader.readAsDataURL(file)
}

function getCropBlob() {
  return new Promise((resolve) => {
    cropperRef.value?.getCropBlob((blob) => resolve(blob))
  })
}

async function handleCropConfirm() {
  uploading.value = true
  try {
    const blob = await getCropBlob()
    if (!blob) {
      ElMessage.error('裁剪失败，请重试')
      return
    }
    const extMap = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
    const ext = extMap[blob.type] || 'png'
    const file = new File([blob], `avatar.${ext}`, { type: blob.type })
    // 不传 animeId → 后端按当前登录用户上传头像
    const res = await uploadFile(file)
    // updateProfile 是全量更新，头像保存需带当前资料字段，避免 username 等被置空
    const info = userStore.userInfo || {}
    await updateProfile({
      username: info.username ?? '',
      email: info.email,
      phoneNumber: info.phoneNumber,
      avatarUrl: res.data,
    })
    await userStore.fetchUserInfo()
    cropVisible.value = false
    ElMessage.success('头像已更新')
  } catch { /* 错误由拦截器统一提示 */ } finally {
    uploading.value = false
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

.avatar-uploader {
  .avatar-wrap {
    position: relative;
    width: 80px;
    height: 80px;
    overflow: hidden;
    border-radius: 50%;
    cursor: pointer;

    &:hover .avatar-mask { opacity: 1; }
  }

  .avatar-mask {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 12px;
    color: #fff;
    background: rgba(0, 0, 0, 0.5);
    opacity: 0;
    transition: opacity 0.2s;
  }
}

.cropper-box {
  width: 100%;
  height: 320px;
  overflow: hidden;
  border-radius: 8px;
}

.crop-tip {
  margin: 14px 0 0;
  font-size: 13px;
  color: #9a8477;
}

/* 圆形取景框：裁剪框/显示层/拖动层裁为圆形，圆外被 modal 遮罩压暗 */
:deep(.cropper-crop-box),
:deep(.cropper-view-box),
:deep(.cropper-face) {
  border-radius: 50%;
}

:deep(.cropper-view-box) {
  overflow: hidden;
}

/* 圆形裁剪框只保留圆上四个方向点，隐藏正方形四角悬浮在圆外的点 */
:deep(.point1),
:deep(.point3),
:deep(.point6),
:deep(.point8) {
  display: none !important;
}
</style>
