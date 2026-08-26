<template>
  <div class="comment-item">
    <el-avatar class="comment-avatar" :size="36" :src="getFileUrl(comment.avatarUrl)" :icon="UserFilled" />
    <div class="comment-body">
      <div class="comment-head">
        <span class="comment-username">{{ comment.username }}</span>
        <span class="comment-time">{{ formatDateTime(comment.createdAt) }}</span>
      </div>
      <div class="comment-content">{{ comment.content }}</div>

      <div v-if="comment.imageList?.length" class="comment-images">
        <el-image
          v-for="(img, i) in comment.imageList"
          :key="img"
          :src="getFileUrl(img)"
          :preview-src-list="comment.imageList.map((p) => getFileUrl(p))"
          :initial-index="i"
          fit="cover"
          lazy
        />
      </div>

      <div class="comment-actions">
        <button class="action-btn" :class="{ active: comment.myType === 1 }" @click="onLike(comment, 1)">
          <el-icon><CaretTop /></el-icon><span>{{ comment.likeCount || 0 }}</span>
        </button>
        <button class="action-btn" :class="{ active: comment.myType === -1 }" @click="onLike(comment, -1)">
          <el-icon><CaretBottom /></el-icon><span>{{ comment.dislikeCount || 0 }}</span>
        </button>
        <button class="action-btn" @click="startReply({ parentId: comment.id, replyToUserId: null, replyToUsername: comment.username })">
          <el-icon><ChatDotRound /></el-icon><span>回复</span>
        </button>
        <button v-if="canDelete" class="action-btn danger" @click="handleDelete">
          <el-icon><Delete /></el-icon><span>删除</span>
        </button>
      </div>

      <!-- 子评论 -->
      <div v-if="children.length" class="comment-children">
        <div v-for="ch in children" :key="ch.id" class="child-item">
          <el-avatar class="child-avatar" :size="28" :src="getFileUrl(ch.avatarUrl)" :icon="UserFilled" />
          <div class="child-main">
            <div class="child-head">
              <span class="child-username">{{ ch.username }}</span>
              <span v-if="ch.replyToUsername" class="child-reply-to">回复 @{{ ch.replyToUsername }}</span>
              <span class="child-time">{{ formatDateTime(ch.createdAt) }}</span>
            </div>
            <div class="child-content">{{ ch.content }}</div>
            <div v-if="ch.imageList?.length" class="comment-images child-images">
              <el-image
                v-for="(img, i) in ch.imageList"
                :key="img"
                :src="getFileUrl(img)"
                :preview-src-list="ch.imageList.map((p) => getFileUrl(p))"
                :initial-index="i"
                fit="cover"
                lazy
              />
            </div>
            <div class="child-actions">
              <button class="action-btn child-btn" :class="{ active: ch.myType === 1 }" @click="onLike(ch, 1)">
                <el-icon><CaretTop /></el-icon><span>{{ ch.likeCount || 0 }}</span>
              </button>
              <button class="action-btn child-btn" :class="{ active: ch.myType === -1 }" @click="onLike(ch, -1)">
                <el-icon><CaretBottom /></el-icon><span>{{ ch.dislikeCount || 0 }}</span>
              </button>
              <button class="action-btn child-btn" @click="startReply({ parentId: comment.id, replyToUserId: ch.userId, replyToUsername: ch.username })">
                <el-icon><ChatDotRound /></el-icon><span>回复</span>
              </button>
              <button v-if="canDeleteChild(ch)" class="action-btn child-btn danger" @click="handleDeleteChild(ch)">
                <el-icon><Delete /></el-icon><span>删除</span>
              </button>
            </div>
          </div>
        </div>

        <div class="children-toggle">
          <el-button v-if="!expanded && comment.replyCount > children.length" link type="primary" :loading="childrenLoading" @click="toggleExpand">
            共 {{ comment.replyCount }} 条回复
          </el-button>
          <el-button v-else-if="expanded && children.length" link type="primary" @click="collapse">收起回复</el-button>
        </div>
      </div>

      <!-- 回复框 -->
      <div v-if="showReplyBox" ref="replyBoxRef" class="reply-box">
        <div class="reply-box-main" @focusin="handleReplyFocusin" @focusout="handleReplyFocusout">
          <div class="reply-box-input">
            <el-input
              v-model="replyText"
              type="textarea"
              :rows="2"
              :autosize="{ minRows: 2, maxRows: 5 }"
              maxlength="2000"
              show-word-limit
              :placeholder="replyTarget.replyToUsername ? `回复 @${replyTarget.replyToUsername}` : '写下你的回复~'"
            />
            <div v-if="replyImageList.length" class="reply-preview">
              <div v-for="img in replyImageList" :key="img.uid" class="preview-item">
                <img :src="img.url" alt="回复图片预览" />
                <button type="button" class="preview-remove" @click="removeReplyImage(img)">
                  <el-icon><Close /></el-icon>
                </button>
              </div>
            </div>
          </div>
          <div v-if="replyFocused" class="reply-toolbar">
            <el-upload
              :show-file-list="false"
              :auto-upload="false"
              accept="image/*"
              :on-change="handleReplyFileChange"
            >
              <el-button text circle size="small" class="upload-btn" :icon="Picture" title="上传图片" />
            </el-upload>
            <div class="reply-toolbar-right">
              <span class="image-count">{{ replyImageList.length }}/9</span>
              <el-button size="small" @click="cancelReply">取消</el-button>
              <el-button size="small" type="primary" :loading="submitting" @click="submitReply">回复</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UserFilled, CaretTop, CaretBottom, ChatDotRound, Delete, Picture, Close } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { getCommentChildren, addComment, deleteComment, likeComment, uploadCommentImage } from '@/api/comment'
import { getFileUrl } from '@/api/file'
import { formatDateTime } from '@/utils/date'

const props = defineProps({
  comment: { type: Object, required: true },
  animeId: { type: Number, required: true },
})

const emit = defineEmits(['deleted'])

const userStore = useUserStore()

const children = ref(props.comment.children ? [...props.comment.children] : [])
const expanded = ref(false)
const childrenLoading = ref(false)
const replyBoxRef = ref(null)
const showReplyBox = ref(false)
const replyText = ref('')
const replyImageList = ref([])
const replyTarget = ref({ parentId: null, replyToUserId: null, replyToUsername: '' })
const replyFocused = ref(false)
let replyBlurTimer = null

function handleReplyFocusin() {
  clearTimeout(replyBlurTimer)
  replyFocused.value = true
}

function handleReplyFocusout() {
  // 延迟关闭：避免点击工具栏按钮时焦点先离开输入框导致工具栏被提前移除
  clearTimeout(replyBlurTimer)
  replyBlurTimer = setTimeout(() => {
    replyFocused.value = false
  }, 150)
}

const submitting = ref(false)
const likingLock = ref(false)

const canDelete = computed(() =>
  userStore.isLoggedIn && (props.comment.userId === userStore.userInfo?.id || userStore.isAdmin),
)

function canDeleteChild(ch) {
  return userStore.isLoggedIn && (ch.userId === userStore.userInfo?.id || userStore.isAdmin)
}

watch(() => props.comment, () => {
  children.value = props.comment.children ? [...props.comment.children] : []
  expanded.value = false
  showReplyBox.value = false
  replyFocused.value = false
})

async function toggleExpand() {
  if (expanded.value) {
    collapse()
    return
  }
  childrenLoading.value = true
  try {
    const res = await getCommentChildren(props.comment.id)
    children.value = res.data || []
    expanded.value = true
  } catch { /* handled */ } finally {
    childrenLoading.value = false
  }
}

function collapse() {
  expanded.value = false
  children.value = props.comment.children ? [...props.comment.children] : []
}

function startReply(target) {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    return
  }
  replyTarget.value = target
  replyText.value = ''
  clearReplyImages()
  replyFocused.value = false
  showReplyBox.value = true
  // 回复框出现后自动滚动到可视位置
  nextTick(() => {
    replyBoxRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function cancelReply() {
  showReplyBox.value = false
  clearReplyImages()
  replyFocused.value = false
}

async function submitReply() {
  if (!replyText.value.trim() && !replyImageList.value.length) {
    ElMessage.warning('请输入回复内容或添加图片')
    return
  }
  submitting.value = true
  try {
    const paths = await uploadImages(replyImageList.value)
    await addComment({
      animeId: props.animeId,
      content: replyText.value.trim(),
      images: paths,
      parentId: replyTarget.value.parentId,
      replyToUserId: replyTarget.value.replyToUserId,
    })
    ElMessage.success('回复成功')
    showReplyBox.value = false
    clearReplyImages()
    replyFocused.value = false
    props.comment.replyCount = (props.comment.replyCount || 0) + 1
    const res = await getCommentChildren(props.comment.id)
    children.value = res.data || []
    expanded.value = true
  } catch { /* handled */ } finally {
    submitting.value = false
  }
}

async function onLike(commentObj, type) {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    return
  }
  if (likingLock.value) return
  likingLock.value = true
  try {
    const res = await likeComment({ commentId: commentObj.id, type })
    commentObj.likeCount = res.data.likeCount
    commentObj.dislikeCount = res.data.dislikeCount
    commentObj.myType = res.data.myType
  } catch { /* handled */ } finally {
    likingLock.value = false
  }
}

async function handleDelete() {
  try {
    await ElMessageBox.confirm('确定删除该评论吗？', '提示', { type: 'warning' })
  } catch { return }
  try {
    await deleteComment(props.comment.id)
    ElMessage.success('删除成功')
    emit('deleted')
  } catch { /* handled */ }
}

async function handleDeleteChild(ch) {
  try {
    await ElMessageBox.confirm('确定删除该回复吗？', '提示', { type: 'warning' })
  } catch { return }
  try {
    await deleteComment(ch.id)
    ElMessage.success('删除成功')
    children.value = children.value.filter((c) => c.id !== ch.id)
    props.comment.replyCount = Math.max(0, (props.comment.replyCount || 0) - 1)
  } catch { /* handled */ }
}

function handleReplyFileChange(uploadFile) {
  // 选择文件后保持工具栏显示（文件选择对话框可能使输入框失焦）
  clearTimeout(replyBlurTimer)
  replyFocused.value = true
  const raw = uploadFile.raw
  if (!raw || !raw.type.startsWith('image/')) {
    ElMessage.warning('仅支持上传图片文件')
    return
  }
  if (raw.size > 10 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 10MB')
    return
  }
  if (replyImageList.value.length >= 9) {
    ElMessage.warning('每条评论最多上传 9 张图片')
    return
  }
  replyImageList.value.push({
    uid: uploadFile.uid || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    raw,
    url: URL.createObjectURL(raw),
  })
}

function removeReplyImage(img) {
  URL.revokeObjectURL(img.url)
  replyImageList.value = replyImageList.value.filter((f) => f.uid !== img.uid)
}

function clearReplyImages() {
  replyImageList.value.forEach((f) => f.url && URL.revokeObjectURL(f.url))
  replyImageList.value = []
}

async function uploadImages(list) {
  const raws = list.map((f) => f.raw).filter(Boolean)
  if (!raws.length) return []
  const results = await Promise.all(raws.map((f) => uploadCommentImage(f)))
  return results.map((r) => r.data)
}
</script>

<style lang="scss" scoped>
.comment-item {
  display: flex;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid #f0edeb;

  &:last-child {
    border-bottom: none;
  }
}

.comment-avatar {
  flex-shrink: 0;
}

.comment-body {
  flex: 1;
  min-width: 0;
}

.comment-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.comment-username {
  font-size: 14px;
  font-weight: 600;
  color: #5c4b55;
}

.comment-time {
  font-size: 12px;
  color: #b8a9a0;
}

.comment-content {
  font-size: 14px;
  line-height: 1.7;
  color: #5c4b55;
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;

  .el-image {
    width: 120px;
    height: 120px;
    border-radius: 6px;
    cursor: pointer;
  }
}

.comment-actions {
  display: flex;
  gap: 4px;
  margin-top: 10px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border: none;
  background: transparent;
  color: #9a8477;
  font-size: 13px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    color: #ff8a5c;
    background: #fff5f1;
  }

  &.active {
    color: #ff8a5c;
  }

  &.danger:hover {
    color: #f56c6c;
    background: #fef0f0;
  }
}

.comment-children {
  margin-top: 12px;
  padding: 4px 0;
  background: #faf8f6;
  border-radius: 8px;
}

.child-item {
  display: flex;
  gap: 10px;
  padding: 10px 14px;

  &:not(:last-child) {
    border-bottom: 1px dashed #efe9e5;
  }
}

.child-avatar {
  flex-shrink: 0;
}

.child-main {
  flex: 1;
  min-width: 0;
}

.child-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.child-username {
  font-size: 13px;
  font-weight: 600;
  color: #5c4b55;
}

.child-reply-to {
  font-size: 12px;
  color: #ff8a5c;
}

.child-time {
  font-size: 12px;
  color: #b8a9a0;
}

.child-content {
  font-size: 13px;
  line-height: 1.6;
  color: #5c4b55;
  white-space: pre-wrap;
  word-break: break-word;
}

.child-images {
  .el-image {
    width: 80px;
    height: 80px;
  }
}

.child-actions {
  display: flex;
  gap: 2px;
  margin-top: 6px;
}

.child-btn {
  font-size: 12px;
  padding: 2px 6px;
}

.children-toggle {
  padding: 8px 14px 10px;
}

.reply-box {
  margin-top: 12px;
  padding: 12px;
  background: #faf8f6;
  border-radius: 8px;
}

.reply-box-input {
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  transition: border-color 0.2s;
  overflow: hidden;

  &:focus-within {
    border-color: #ff8a5c;
  }

  :deep(.el-textarea__inner) {
    border: none;
    box-shadow: none;
    padding: 8px 10px;
    resize: vertical;
  }
}

.reply-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 10px 8px;

  .preview-item {
    position: relative;
    width: 56px;
    height: 56px;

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
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 11px;
      padding: 0;

      &:hover {
        background: rgba(0, 0, 0, 0.8);
      }
    }
  }
}

.reply-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;

  .upload-btn {
    font-size: 14px;
    color: #9a8477;

    &:hover {
      color: #ff8a5c;
    }
  }

  .reply-toolbar-right {
    display: flex;
    align-items: center;
    gap: 8px;

    .image-count {
      font-size: 12px;
      color: #b8a9a0;
    }
  }
}
</style>
