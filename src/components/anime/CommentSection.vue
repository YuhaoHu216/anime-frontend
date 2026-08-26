<template>
  <div class="comment-section">
    <h3 class="comment-title">
      评论
      <span class="comment-total">{{ total }}</span>
    </h3>

    <!-- 评论输入框 -->
    <div v-if="userStore.isLoggedIn" class="comment-editor">
      <el-avatar
        class="editor-avatar"
        :size="40"
        :src="getFileUrl(userStore.userInfo?.avatarUrl)"
        :icon="UserFilled"
      />
      <div class="editor-main" @focusin="handleEditorFocusin" @focusout="handleEditorFocusout">
        <!-- 输入框容器：textarea + 内嵌图片预览 -->
        <div class="editor-box" :class="{ active: editorFocused }">
          <el-input
            v-model="inputText"
            type="textarea"
            :rows="3"
            :autosize="{ minRows: 2, maxRows: 6 }"
            maxlength="2000"
            show-word-limit
            placeholder="友善评论，理性发言~"
          />
          <div v-if="imageList.length" class="editor-preview">
            <div v-for="img in imageList" :key="img.uid" class="preview-item">
              <img :src="img.url" alt="评论图片预览" />
              <button type="button" class="preview-remove" @click="removeImage(img)">
                <el-icon><Close /></el-icon>
              </button>
            </div>
          </div>
        </div>

        <!-- 工具栏：输入框聚焦才显示 -->
        <div v-if="editorFocused" class="editor-toolbar">
          <el-upload
            :show-file-list="false"
            :auto-upload="false"
            accept="image/*"
            :on-change="handleFileChange"
          >
            <el-button text circle size="small" class="upload-btn" :icon="Picture" title="上传图片" />
          </el-upload>
          <div class="toolbar-right">
            <span class="image-count">{{ imageList.length }}/9</span>
            <el-button type="primary" size="small" :loading="submitting" @click="submitTop">发布</el-button>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="comment-login-tip">
      登录后参与评论
      <el-button link type="primary" @click="goLogin">去登录</el-button>
    </div>

    <!-- 评论列表 -->
    <div v-loading="loading" class="comment-list">
      <template v-if="comments.length">
        <CommentItem
          v-for="c in comments"
          :key="c.id"
          :comment="c"
          :anime-id="animeId"
          @deleted="loadList"
        />
        <Pagination
          v-if="total > pageSize"
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          @change="onPageChange"
        />
      </template>
      <el-empty v-else-if="!loading" description="暂无评论，快来抢沙发~" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { UserFilled, Picture, Close } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { getComments, addComment, uploadCommentImage } from '@/api/comment'
import { getFileUrl } from '@/api/file'
import CommentItem from './CommentItem.vue'
import Pagination from '@/components/common/Pagination.vue'

const props = defineProps({
  animeId: { type: Number, required: true },
})

const router = useRouter()
const userStore = useUserStore()

const comments = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const submitting = ref(false)
const inputText = ref('')
const imageList = ref([])
const editorFocused = ref(false)
let blurTimer = null

function handleEditorFocusin() {
  clearTimeout(blurTimer)
  editorFocused.value = true
}

function handleEditorFocusout() {
  // 延迟关闭：避免点击工具栏按钮时焦点先离开输入框导致工具栏被提前移除
  clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    editorFocused.value = false
  }, 150)
}

async function loadList() {
  loading.value = true
  try {
    const res = await getComments({ animeId: props.animeId, page: page.value, pageSize: pageSize.value })
    comments.value = res.data.rows || []
    total.value = res.data.total || 0
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

function onPageChange(p) {
  page.value = p
  loadList()
}

function handleFileChange(uploadFile) {
  // 选择文件后保持工具栏显示（文件选择对话框可能使输入框失焦）
  clearTimeout(blurTimer)
  editorFocused.value = true
  const raw = uploadFile.raw
  if (!raw || !raw.type.startsWith('image/')) {
    ElMessage.warning('仅支持上传图片文件')
    return
  }
  if (raw.size > 10 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 10MB')
    return
  }
  if (imageList.value.length >= 9) {
    ElMessage.warning('每条评论最多上传 9 张图片')
    return
  }
  imageList.value.push({
    uid: uploadFile.uid || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    raw,
    url: URL.createObjectURL(raw),
  })
}

function removeImage(img) {
  URL.revokeObjectURL(img.url)
  imageList.value = imageList.value.filter((f) => f.uid !== img.uid)
}

function clearImages() {
  imageList.value.forEach((f) => f.url && URL.revokeObjectURL(f.url))
  imageList.value = []
}

async function submitTop() {
  if (!inputText.value.trim() && !imageList.value.length) {
    ElMessage.warning('请输入评论内容或添加图片')
    return
  }
  submitting.value = true
  try {
    const paths = await uploadImages(imageList.value)
    await addComment({ animeId: props.animeId, content: inputText.value.trim(), images: paths })
    ElMessage.success('评论成功')
    inputText.value = ''
    clearImages()
    page.value = 1
    loadList()
  } catch { /* handled */ } finally {
    submitting.value = false
  }
}

async function uploadImages(list) {
  const raws = list.map((f) => f.raw).filter(Boolean)
  if (!raws.length) return []
  const results = await Promise.all(raws.map((f) => uploadCommentImage(f)))
  return results.map((r) => r.data)
}

function goLogin() {
  router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } })
}

onMounted(loadList)
watch(() => props.animeId, () => {
  page.value = 1
  loadList()
})
</script>

<style lang="scss" scoped>
.comment-section {
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid #e4e7ed;
}

.comment-title {
  font-size: 18px;
  font-weight: 700;
  color: #5c4b55;
  margin-bottom: 20px;

  .comment-total {
    margin-left: 6px;
    font-size: 14px;
    font-weight: 400;
    color: #9a8477;
  }
}

.comment-editor {
  display: flex;
  gap: 12px;
  margin-bottom: 28px;

  .editor-avatar {
    flex-shrink: 0;
  }

  .editor-main {
    flex: 1;
  }
}

.editor-box {
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  transition: border-color 0.2s;
  overflow: hidden;

  &.active {
    border-color: #ff8a5c;
  }

  :deep(.el-textarea__inner) {
    border: none;
    box-shadow: none;
    padding: 10px 12px;
    resize: vertical;
  }
}

.editor-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 12px 10px;

  .preview-item {
    position: relative;
    width: 72px;
    height: 72px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 4px;
      display: block;
    }

    .preview-remove {
      position: absolute;
      top: -6px;
      right: -6px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 12px;
      padding: 0;

      &:hover {
        background: rgba(0, 0, 0, 0.8);
      }
    }
  }
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;

  .upload-btn {
    font-size: 16px;
    color: #9a8477;

    &:hover {
      color: #ff8a5c;
    }
  }

  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 12px;

    .image-count {
      font-size: 12px;
      color: #b8a9a0;
    }
  }
}

.comment-login-tip {
  margin-bottom: 20px;
  padding: 14px 16px;
  background: #f7f4f1;
  border-radius: 8px;
  color: #9a8477;
  font-size: 14px;
}

.comment-list {
  min-height: 60px;
}
</style>
