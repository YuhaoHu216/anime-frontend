<template>
  <div class="page-container">
    <div v-if="loading" v-loading="loading" style="min-height:300px" />
    <template v-else-if="anime">
      <div class="detail-layout">
        <div class="detail-cover">
          <el-image :src="coverSrc" :alt="anime.nameCn" :preview-src-list="[coverSrc]" fit="cover" :initial-index="0" />
        </div>
        <div class="detail-info">
          <h1 class="detail-title">{{ anime.nameCn }}</h1>
          <p v-if="anime.nameJp" class="detail-subtitle">{{ anime.nameJp }}</p>

          <el-descriptions :column="2" border size="large" class="detail-desc">
            <el-descriptions-item label="播出时间">{{ anime.broadcastTime || '-' }}</el-descriptions-item>
            <el-descriptions-item label="评分">
              <span class="score-text">{{ anime.bangumiScore || '-' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="总集数">{{ anime.episode || '-' }}集</el-descriptions-item>
            <el-descriptions-item label="审核状态">
              <el-tag :type="reviewTagType">{{ reviewStatusText }}</el-tag>
            </el-descriptions-item>
          </el-descriptions>

          <div v-if="userStore.isLoggedIn" class="watch-progress">
            <div class="watch-progress-head">
              <span class="label">我的追番进度：</span>
              <template v-if="totalEpisodeCount > 0">
                <span class="watch-progress-text">{{ watchedCount }} / {{ totalEpisodeCount }} 集</span>
                <span v-if="extraCount > 0" class="watch-progress-detail">（正片 {{ anime.episode }} + 番外 {{ extraCount }}）</span>
              </template>
              <span v-else class="watch-progress-text">暂无剧集数据</span>
            </div>
            <el-progress v-if="totalEpisodeCount > 0" :percentage="progressPercent" :stroke-width="10" color="#67c23a" />
          </div>

          <div v-if="anime.tags?.length" class="detail-tags">
            <span class="label">标签：</span>
            <el-tag v-for="tag in anime.tags" :key="tag.id" type="info" effect="plain">{{ tag.name }}</el-tag>
          </div>

          <div v-if="anime.officialWebsite" class="detail-link">
            <span class="label">官网：</span>
            <a :href="anime.officialWebsite" target="_blank">{{ anime.officialWebsite }}</a>
          </div>

          <div v-if="anime.bangumiUrl" class="detail-link">
            <span class="label">Bangumi：</span>
            <a :href="anime.bangumiUrl" target="_blank">{{ anime.bangumiUrl }}</a>
          </div>

          <div v-if="anime.description" class="detail-desc-text">
            <span class="label">简介：</span>
            <p>{{ anime.description }}</p>
          </div>

          <div v-if="anime.reviewComment" class="detail-review">
            <span class="label">审核备注：</span>
            <p>{{ anime.reviewComment }}</p>
          </div>

          <div v-if="anime.episodes?.length" class="episode-section">
            <h3 class="episode-title">剧集列表</h3>
            <div class="episode-grid">
              <el-tooltip
                v-for="ep in anime.episodes"
                :key="ep.epNo"
                placement="top"
                effect="light"
              >
                <template #content>
                  <div class="ep-tip">
                    <div class="ep-tip-name">{{ ep.name || `第 ${ep.epNo} 集` }}</div>
                    <div v-if="ep.airDate" class="ep-tip-row">放送：{{ ep.airDate }}</div>
                    <div v-if="formatSecondsToDuration(ep.duration)" class="ep-tip-row">时长：{{ formatSecondsToDuration(ep.duration) }}</div>
                    <div v-if="isWatchedEp(ep)" class="ep-tip-row ep-tip-watched">已看于 {{ watchedDatesOf(ep).join('、') }}</div>
                    <div v-else class="ep-tip-row">未看</div>
                  </div>
                </template>
                <div class="episode-block" :class="{ watched: isWatchedEp(ep) }">{{ ep.epNo }}</div>
              </el-tooltip>
            </div>
          </div>

          <div class="detail-actions">
            <el-button v-if="userStore.isLoggedIn" type="primary" @click="showAddCollection = true">
              <el-icon><Star /></el-icon><span>加入收藏</span>
            </el-button>
            <el-button v-if="userStore.isLoggedIn" type="success" @click="showWatchLog = true">
              <el-icon><Timer /></el-icon><span>记录追番</span>
            </el-button>
            <template v-if="userStore.isAdmin || userStore.userInfo?.id === anime.submittedBy">
              <el-button type="warning" @click="$router.push(`/anime/${anime.id}/edit`)">
                <el-icon><Edit /></el-icon><span>编辑</span>
              </el-button>
              <el-button type="danger" @click="handleDelete">
                <el-icon><Delete /></el-icon><span>删除</span>
              </el-button>
            </template>
          </div>
        </div>
      </div>

      <!-- 评论区 -->
      <CommentSection v-if="anime" :anime-id="anime.id" />

      <!-- 加入收藏弹窗 -->
      <el-dialog v-model="showAddCollection" title="加入收藏夹" width="400px">
        <el-select v-model="selectedCollection" placeholder="选择收藏夹" style="width:100%">
          <el-option v-for="col in collections" :key="col.id" :label="col.name" :value="col.id" />
        </el-select>
        <template #footer>
          <el-button @click="showAddCollection = false">取消</el-button>
          <el-button type="primary" :disabled="!selectedCollection" @click="handleAddToCollection">确定</el-button>
        </template>
      </el-dialog>

      <!-- 追番记录弹窗 -->
      <WatchLogForm
        v-if="showWatchLog"
        :anime-id="anime.id"
        :anime-name="anime.nameCn"
        @close="showWatchLog = false"
        @saved="showWatchLog = false; loadWatchProgress()"
      />
    </template>
    <el-empty v-else description="动漫不存在" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Star, Timer, Edit, Delete } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { getAnimeById, deleteAnime } from '@/api/anime'
import { getCollections, addToCollection } from '@/api/collection'
import { getWatchProgress } from '@/api/watch'
import { getFileUrl } from '@/api/file'
import { formatSecondsToDuration } from '@/utils/duration'
import { REVIEW_STATUS_MAP } from '@/utils/constants'
import WatchLogForm from '@/components/watch/WatchLogForm.vue'
import CommentSection from '@/components/anime/CommentSection.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const anime = ref(null)
const collections = ref([])
const selectedCollection = ref(null)
const showAddCollection = ref(false)
const showWatchLog = ref(false)
const watchProgress = ref({ maxEpEnd: 0, watchedEpNos: [], watchedEpDates: {} })

const coverSrc = computed(() => getFileUrl(anime.value?.coverUrl))

const reviewStatusText = computed(() => REVIEW_STATUS_MAP[anime.value?.reviewStatus] || anime.value?.reviewStatus || '-')

const reviewTagType = computed(() => {
  const map = { pending: 'warning', approved: 'success', rejected: 'danger' }
  return map[anime.value?.reviewStatus] || 'info'
})

// 追番进度：已看集数（含番外）/ 总集数（正片 + 番外）
const watchedCount = computed(() => watchProgress.value.watchedEpNos?.length || 0)
const totalEpisodeCount = computed(() => anime.value?.episodes?.length || anime.value?.episode || 0)
const extraCount = computed(() => Math.max(0, totalEpisodeCount.value - (anime.value?.episode || 0)))
const progressPercent = computed(() => {
  if (!totalEpisodeCount.value) return 0
  return Math.round((watchedCount.value / totalEpisodeCount.value) * 100)
})

async function fetchDetail() {
  loading.value = true
  try {
    const res = await getAnimeById(route.params.id)
    anime.value = res.data
    loadWatchProgress()
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

async function loadWatchProgress() {
  if (!userStore.isLoggedIn || !anime.value) return
  try {
    const res = await getWatchProgress(anime.value.id)
    watchProgress.value = res.data || { maxEpEnd: 0, watchedEpNos: [], watchedEpDates: {} }
  } catch { /* ignore */ }
}

function isWatchedEp(row) {
  const no = String(row.epNo || '').trim()
  return watchProgress.value.watchedEpNos?.includes(no) || false
}

// 某集的观看日期列表（yyyy-MM-dd，按日期升序）
function watchedDatesOf(row) {
  const no = String(row.epNo || '').trim()
  return watchProgress.value.watchedEpDates?.[no] || []
}

async function loadCollections() {
  if (!userStore.isLoggedIn) return
  try {
    const res = await getCollections()
    collections.value = res.data || []
  } catch { /* ignore */ }
}

async function handleAddToCollection() {
  try {
    await addToCollection(selectedCollection.value, anime.value.id)
    ElMessage.success('已加入收藏夹')
    showAddCollection.value = false
  } catch { /* handled */ }
}

async function handleDelete() {
  try {
    await ElMessageBox.confirm('确定要删除该动漫吗？', '警告', { type: 'warning' })
  } catch { return }
  try {
    await deleteAnime(anime.value.id)
    ElMessage.success('删除成功')
    router.push('/anime')
  } catch { /* handled */ }
}

onMounted(() => {
  fetchDetail()
  loadCollections()
})
</script>

<style lang="scss" scoped>
.detail-layout {
  display: flex;
  align-items: flex-start;
  gap: 32px;

  @media (max-width: 768px) {
    flex-direction: column;
  }
}

.detail-cover {
  width: 280px;
  flex-shrink: 0;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  cursor: pointer;

  .el-image {
    width: 100%;
    display: block;
    aspect-ratio: 7/10;
  }
}

.detail-info { flex: 1; }

.detail-title { font-size: 28px; font-weight: 700; color: #5c4b55; }
.detail-subtitle { font-size: 16px; color: #9a8477; margin-top: 4px; }

.detail-desc { margin: 20px 0; }

.score-text { color: #e6a23c; font-weight: 600; }

.detail-tags, .detail-link, .detail-desc-text, .detail-review {
  margin-top: 16px;
  .label { font-weight: 600; color: #9a8477; margin-right: 8px; }
  p { margin-top: 4px; color: #9a8477; line-height: 1.6; }
}

.detail-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.detail-link a { color: #ff8a5c; }

.episode-section { margin-top: 24px; }
.episode-title { font-size: 16px; font-weight: 600; color: #5c4b55; margin-bottom: 12px; }

.episode-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.episode-block {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e4e7ed;
  color: #606266;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #ff8a5c;
    color: #ff8a5c;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }

  &.watched {
    background: #e3f5ec;
    border-color: #b6e3cf;
    color: #67c23a;
  }
}

.ep-tip {
  .ep-tip-name {
    font-weight: 600;
    font-size: 13px;
    margin-bottom: 4px;
    color: #5c4b55;
  }
  .ep-tip-row {
    font-size: 12px;
    line-height: 1.7;
    color: #9a8477;
  }
  .ep-tip-watched { color: #67c23a; font-weight: 600; }
}

.watch-progress {
  margin-top: 16px;
  padding: 12px 14px;
  background: #f4f4f5;
  border-radius: 6px;
  color: #9a8477;

  .watch-progress-head {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 8px;
  }
  .label { font-weight: 600; color: #9a8477; margin-right: 8px; }
  .watch-progress-text { font-weight: 600; color: #5c4b55; }
  .watch-progress-detail { font-size: 12px; }
}

.detail-actions {
  margin-top: 24px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
