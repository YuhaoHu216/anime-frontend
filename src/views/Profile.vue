
<template>
  <LoginGuard>
    <div class="page-container">
    <h1 class="page-title">个人中心</h1>

    <div class="profile-banner">
      <div class="banner-avatar" @click="triggerAvatarPicker">
        <el-avatar :size="72" :src="avatarDisplay" icon="UserFilled" />
        <div class="banner-avatar-edit"><el-icon><Camera /></el-icon></div>
      </div>
      <div class="banner-info">
        <div class="banner-name">{{ userStore.userInfo?.username || '未设置用户名' }}</div>
        <div class="banner-meta">
          <span class="banner-account">账号：{{ userStore.userInfo?.account || '-' }}</span>
        </div>
      </div>
      <div class="banner-action">
        <el-button round @click="triggerAvatarPicker">更换头像</el-button>
      </div>
      <input ref="bannerFileRef" type="file" accept="image/*" class="hidden-input" @change="onBannerFileChange" />
    </div>

    <div class="profile-grid">
      <div class="profile-col">
        <el-card class="profile-card">
          <template #header>
            <div class="card-header">
              <el-icon class="card-header-icon"><User /></el-icon>
              <span>个人资料</span>
            </div>
          </template>
          <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="form.username" />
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

          <div class="form-divider"></div>
          <div class="section-title">修改密码</div>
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
      </div>

      <div class="profile-col">
        <el-card class="profile-card">
          <template #header>
            <div class="card-header">
              <el-icon class="card-header-icon"><Share /></el-icon>
              <span>分享与隐私</span>
            </div>
          </template>
          <div class="privacy-list">
            <div class="privacy-item">
              <div class="privacy-item-info">
                <div class="privacy-item-name">个人信息公开</div>
                <div class="privacy-item-desc">开启后，访客可在公开主页看到你的基本资料</div>
              </div>
              <el-switch v-model="privacy.profilePublic" />
            </div>
            <div class="privacy-item">
              <div class="privacy-item-info">
                <div class="privacy-item-name">收藏夹公开</div>
                <div class="privacy-item-desc">开启后，访客可浏览你的收藏夹内容</div>
              </div>
              <el-switch v-model="privacy.collectionPublic" />
            </div>
            <div class="privacy-item">
              <div class="privacy-item-info">
                <div class="privacy-item-name">追番记录公开</div>
                <div class="privacy-item-desc">开启后，访客可查看你的追番记录</div>
              </div>
              <el-switch v-model="privacy.watchPublic" />
            </div>
          </div>
          <div class="privacy-footer">
            <el-button type="primary" :loading="privacySaving" @click="handleSavePrivacy">保存隐私设置</el-button>
          </div>
          <div class="share-section">
            <p class="share-tip">开启上方公开开关后，他人可通过以下链接访问你的公开信息</p>
            <div class="share-link-box">
              <div class="share-link-text">{{ shareLink }}</div>
              <el-button type="primary" :icon="CopyDocument" round @click="handleCopyLink">复制链接</el-button>
            </div>
          </div>
        </el-card>
      </div>
    </div>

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
import { User, Share, Camera, CopyDocument } from '@element-plus/icons-vue'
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

// 顶部横幅的头像更换入口（复用裁剪流程）
const bannerFileRef = ref(null)

function triggerAvatarPicker() {
  bannerFileRef.value?.click()
}

function onBannerFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  if (!file.type?.startsWith('image/')) {
    ElMessage.error('请选择图片文件')
    return
  }
  const reader = new FileReader()
  reader.onload = (ev) => {
    cropImg.value = ev.target.result
    cropVisible.value = true
  }
  reader.readAsDataURL(file)
  e.target.value = ''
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
.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: stretch;
}

.profile-col {
  display: flex;
  flex-direction: column;
  gap: 20px;

  .profile-card {
    flex: 1;
  }
}

/* 顶部个人资料横幅 */
.profile-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px 28px;
  margin-bottom: 20px;
  border-radius: 14px;
  background: linear-gradient(135deg, #ffe3c9 0%, #ffd8c0 100%);
  border: 1px solid #f5d5c0;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    right: -40px;
    top: -40px;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.35);
  }
}

.banner-avatar {
  position: relative;
  flex-shrink: 0;
  cursor: pointer;

  :deep(.el-avatar) {
    border: 3px solid #fff;
    box-shadow: 0 4px 14px rgba(255, 138, 92, 0.3);
  }
}

.banner-avatar-edit {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ff8a5c;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  border: 2px solid #fff;
  transition: transform 0.2s;
}

.banner-avatar:hover .banner-avatar-edit { transform: scale(1.15); }

.banner-info {
  flex: 1;
  position: relative;
  z-index: 1;
}

.banner-name {
  font-size: 22px;
  font-weight: 700;
  color: #5c4b55;
}

.banner-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
  font-size: 13px;
  color: #8a7266;
}

.banner-action {
  position: relative;
  z-index: 1;
}

.hidden-input { display: none; }

/* 卡片 */
.profile-card {
  border-radius: 14px;
  border: 1px solid #f5e6dc;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
  }

  :deep(.el-card__header) {
    padding: 16px 20px;
    border-bottom: 1px solid #f5e6dc;
  }

  :deep(.el-card__body) {
    padding: 20px;
  }
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #5c4b55;
}

.card-header-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #fff0e5;
  color: #ff8a5c;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

/* 表单分区 */
.form-divider {
  margin: 20px 0;
  border-top: 1px solid #f5e6dc;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #5c4b55;
  margin-bottom: 16px;
}

/* 隐私设置列表 */
.privacy-list {
  display: flex;
  flex-direction: column;
}

.privacy-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid #f5e6dc;

  &:last-child { border-bottom: none; }
}

.privacy-item-name {
  font-size: 15px;
  font-weight: 600;
  color: #5c4b55;
}

.privacy-item-desc {
  font-size: 12px;
  color: #b79b8f;
  margin-top: 2px;
}

.privacy-footer {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

/* 分享链接框 */
.share-section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f5e6dc;
}

.share-tip {
  margin: 0 0 12px;
  font-size: 13px;
  color: #9a8477;
}

.share-link-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: #fff6f1;
  border: 1px dashed #ffd3ae;
  border-radius: 10px;
}

.share-link-text {
  flex: 1;
  font-size: 13px;
  color: #9a8477;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }

  .profile-banner {
    flex-direction: column;
    text-align: center;
    gap: 12px;
  }

  .banner-meta { justify-content: center; }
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
