<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" class="anime-form">
    <div class="form-body">
      <div class="form-fields">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="中文名" prop="nameCn">
              <el-input v-model="form.nameCn" placeholder="必填" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="日文名" prop="nameJp">
              <el-input v-model="form.nameJp" placeholder="选填" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="放送时间" prop="broadcastTime">
              <el-date-picker
                v-model="form.broadcastTime"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择放送时间"
                style="width:100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="评分" prop="bangumiScore">
              <el-popover
                placement="bottom-start"
                :width="200"
                trigger="click"
                :visible="pickerVisible"
                @hide="pickerVisible = false"
              >
                <template #reference>
                  <el-input
                    v-model="form.bangumiScore"
                    placeholder="如：8.5"
                    @focus="pickerVisible = true"
                    @blur="onInputBlur"
                  />
                </template>
                <div class="score-picker-panel" @mousedown.prevent>
                  <div class="score-picker-step">1. 选择整数位</div>
                  <div class="score-picker-options">
                    <span
                      v-for="i in scoreIntegerOptions"
                      :key="i"
                      :class="['score-option', { active: scoreInteger === i }]"
                      @click="onScoreIntChange(i)"
                    >{{ i }}</span>
                  </div>
                  <template v-if="scoreInteger !== null">
                    <div class="score-picker-step">2. 选择小数位</div>
                    <div class="score-picker-options">
                      <span
                        v-for="i in 10"
                        :key="i - 1"
                        :class="['score-option', 'score-option-dec', { active: scoreDecimal === i - 1 }]"
                        @click="onScoreDecChange(i - 1)"
                      >{{ i - 1 }}</span>
                    </div>
                  </template>
                </div>
              </el-popover>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="总集数" prop="episode">
              <el-popover
                placement="bottom-start"
                :width="220"
                trigger="click"
                :visible="episodePickerVisible"
                @hide="episodePickerVisible = false"
              >
                <template #reference>
                  <el-input
                    v-model="form.episode"
                    placeholder="集数"
                    @focus="episodePickerVisible = true"
                    @blur="onEpisodeInputBlur"
                  />
                </template>
                <div class="score-picker-panel" @mousedown.prevent>
                  <div class="score-picker-step">常用集数</div>
                  <div class="score-picker-options">
                    <span
                      v-for="n in commonEpisodes"
                      :key="n"
                      :class="['score-option', { active: form.episode === n }]"
                      @click="onEpisodePick(n)"
                    >{{ n }}</span>
                  </div>
                </div>
              </el-popover>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="10">
            <el-form-item label="官网" prop="officialWebsite">
              <el-input v-model="form.officialWebsite" placeholder="选填" />
            </el-form-item>
          </el-col>
          <el-col :span="14">
            <el-form-item label="Bangumi地址" prop="bangumiUrl">
              <div class="bangumi-url-row">
                <el-input v-model="form.bangumiUrl" placeholder="必填，如 https://bangumi.tv/subject/123456" />
                <el-button
                  type="success"
                  :loading="parsing"
                  :disabled="!form.bangumiUrl || parsing"
                  @click="handleParseBangumi"
                >
                  {{ parsing ? '解析中...' : '解析' }}
                </el-button>
              </div>
              <p class="bangumi-hint">仅在本地启动前端并开启 Clash 代理时可用解析功能</p>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="简介" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="4" placeholder="必填" />
        </el-form-item>

        <el-form-item label="标签" prop="tagIds">
          <TagSelector v-model="form.tagIds" />
        </el-form-item>
      </div>

      <div class="form-side">
        <el-form-item label="封面" prop="cover" label-position="top">
          <div class="cover-upload">
            <el-upload
              :auto-upload="false"
              :show-file-list="false"
              accept="image/*"
              :on-change="handleFileChange"
            >
              <div class="cover-preview" :style="coverStyle">
                <img v-if="coverPreview" :src="coverPreview" alt="封面预览" />
                <template v-else>
                  <el-icon :size="40"><Plus /></el-icon>
                  <span>点击选择封面</span>
                </template>
              </div>
            </el-upload>
            <p v-if="uploading" class="upload-tip">上传中...</p>
            <p v-if="coverUrl && !uploading" class="upload-tip upload-success">封面已就绪</p>
          </div>
        </el-form-item>
      </div>
    </div>

    <el-form-item label="剧集信息" class="episode-form-item">
      <div class="episode-editor">
        <div class="episode-toolbar">
          <el-button size="small" type="primary" @click="addEpisode">添加一集</el-button>
          <el-button
            size="small"
            type="success"
            :loading="syncingEpisodes"
            :disabled="!form.bangumiUrl || syncingEpisodes"
            @click="syncEpisodes"
          >
            从 Bangumi 同步剧集
          </el-button>
        </div>
        <el-table :data="form.episodes" border size="small" empty-text="暂无剧集，可手动添加或从 Bangumi 同步">
          <el-table-column label="集号" width="110">
            <template #default="{ row }">
              <el-input v-model="row.epNo" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="集名" min-width="180">
            <template #default="{ row }">
              <el-input v-model="row.name" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="放送日期" width="170">
            <template #default="{ row }">
              <el-date-picker
                v-model="row.airDate"
                type="date"
                value-format="YYYY-MM-DD"
                size="small"
                style="width:100%"
              />
            </template>
          </el-table-column>
          <el-table-column label="时长" width="140">
            <template #default="{ row }">
              <el-input
                v-model="row.durationText"
                size="small"
                placeholder="如 24:30"
                @blur="row.duration = parseDurationInput(row.durationText)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="70">
            <template #default="{ $index }">
              <el-button type="danger" size="small" text @click="form.episodes.splice($index, 1)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-form-item>

    <el-form-item>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">
        {{ submitText }}
      </el-button>
      <el-button @click="$router.back()">取消</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import TagSelector from '@/components/anime/TagSelector.vue'
import { createTag } from '@/api/admin'
import { prepareAnime } from '@/api/anime'
import { useAppStore } from '@/stores/app'
import { uploadFile } from '@/api/file'
import { getFileUrl } from '@/api/file'
import { extractSubjectId, extractWebsiteFromInfobox, convertBangumiEpisode } from '@/utils/bangumi'
import { fetchSubjectById, fetchImageAsBlob, fetchSubjectEpisodes } from '@/api/bangumi'
import { formatSecondsToDuration, parseDurationInput } from '@/utils/duration'

const props = defineProps({
  initialValues: { type: Object, default: () => ({}) },
  isEdit: { type: Boolean, default: false },
  submitText: { type: String, default: '提交' },
  onSubmit: { type: Function, required: true },
})

const appStore = useAppStore()

const formRef = ref(null)
const submitting = ref(false)
const uploading = ref(false)
const coverFile = ref(null)
const coverPreview = ref('')
const coverUrl = ref('')
const parsing = ref(false) // Bangumi 解析 loading 状态
const syncingEpisodes = ref(false) // 剧集同步 loading 状态

// 评分快速选择器
const pickerVisible = ref(false)
const scoreInteger = ref(null)
const scoreDecimal = ref(null)
const scoreIntegerOptions = [5, 6, 7, 8, 9]

function onScoreIntChange(val) {
  scoreInteger.value = val
  scoreDecimal.value = null
  form.bangumiScore = String(val)
}

function onScoreDecChange(val) {
  scoreDecimal.value = val
  form.bangumiScore = `${scoreInteger.value}.${val}`
  pickerVisible.value = false
}

function onInputBlur() {
  setTimeout(() => {
    pickerVisible.value = false
  }, 200)
}

// 总集数快速选择器
const episodePickerVisible = ref(false)
const commonEpisodes = [1, 2, 12, 13, 16, 22, 24]

function onEpisodePick(n) {
  form.episode = n
  episodePickerVisible.value = false
}

function onEpisodeInputBlur() {
  setTimeout(() => {
    episodePickerVisible.value = false
  }, 200)
}

const form = reactive({
  id: null,
  nameCn: '',
  nameJp: '',
  broadcastTime: '',
  bangumiScore: '',
  episode: null,
  officialWebsite: '',
  bangumiUrl: '',
  description: '',
  tagIds: [],
  cover: '',
  episodes: [],
})

// 统一构造剧集行（含时长输入文本）
function toEpisodeRow(data) {
  return {
    epNo: data.epNo ?? '',
    name: data.name || '',
    airDate: data.airDate || '',
    duration: data.duration ?? null,
    durationText: formatSecondsToDuration(data.duration),
    sort: data.sort ?? 0,
  }
}

const validateCover = (_rule, _value, callback) => {
  if (coverUrl.value || coverFile.value) {
    callback()
  } else {
    callback(new Error('请上传封面'))
  }
}

const rules = {
  nameCn: [{ required: true, message: '请输入中文名', trigger: 'blur' }],
  broadcastTime: [{ required: true, message: '请选择放送时间', trigger: 'change' }],
  bangumiScore: [{ required: true, message: '请输入评分', trigger: 'blur' }],
  episode: [{ required: true, message: '请输入总集数', trigger: 'blur' }],
  description: [{ required: true, message: '请输入简介', trigger: 'blur' }],
  bangumiUrl: [{ required: true, message: '请输入Bangumi地址', trigger: 'blur' }],
  tagIds: [{ required: true, message: '请至少选择一个标签', trigger: 'change', type: 'array', min: 1 }],
  cover: [{ required: true, message: '请上传封面', trigger: 'change', validator: validateCover }],
}

// 编辑模式回填
watch(() => props.initialValues, (val) => {
  if (val && Object.keys(val).length > 0) {
    form.id = val.id
    form.nameCn = val.nameCn || ''
    form.nameJp = val.nameJp || ''
    form.broadcastTime = val.broadcastTime || ''
    form.bangumiScore = val.bangumiScore || ''
    form.episode = val.episode || null
    form.officialWebsite = val.officialWebsite || ''
    form.bangumiUrl = val.bangumiUrl || ''
    form.description = val.description || ''
    form.tagIds = val.tags?.map(t => t.id) || val.tagIds || []
    coverUrl.value = val.coverUrl || ''
    coverPreview.value = getFileUrl(val.coverUrl) || ''
    form.cover = val.coverUrl ? 'exists' : ''
    form.episodes = (val.episodes || []).map(e => toEpisodeRow(e))
  }
}, { immediate: true })

const coverStyle = computed(() => ({
  backgroundImage: coverPreview.value ? `url(${coverPreview.value})` : 'none',
}))

// 评分格式化：整数补一位小数（如 8 → "8.0"），小数原样保留（如 8.5 → "8.5"）
function formatScore(score) {
  const n = Number(score)
  if (!Number.isFinite(n)) return String(score)
  return Number.isInteger(n) ? `${n}.0` : String(n)
}

// Bangumi 地址解析：前端直连 Bangumi API 获取信息并自动填充表单
async function handleParseBangumi() {
  const subjectId = extractSubjectId(form.bangumiUrl)
  if (!subjectId) {
    ElMessage.warning('无法识别 Bangumi 地址，请检查 URL 格式')
    return
  }

  parsing.value = true
  try {
    const subject = await fetchSubjectById(subjectId)

    // Bangumi API 原始字段 → 表单字段
    if (subject.name_cn) form.nameCn = subject.name_cn
    if (subject.name) form.nameJp = subject.name
    if (subject.summary) form.description = subject.summary.replace(/<[^>]*>/g, '').trim()
    if (subject.date) form.broadcastTime = subject.date
    if (subject.eps) form.episode = subject.eps
    if (subject.rating?.score) form.bangumiScore = formatScore(subject.rating.score)
    form.bangumiUrl = `https://bangumi.tv/subject/${subjectId}`

    // infobox 中提取官网
    const website = extractWebsiteFromInfobox(subject.infobox)
    if (website) form.officialWebsite = website

    // 下载封面
    const imageUrl = subject.images?.large || subject.images?.common
    if (imageUrl) {
      try {
        const blob = await fetchImageAsBlob(imageUrl)
        if (blob && blob.type.startsWith('image/')) {
          const fileName = imageUrl.split('/').pop() || 'cover.jpg'
          const file = new File([blob], fileName, { type: blob.type })
          coverFile.value = file
          coverPreview.value = URL.createObjectURL(blob)
          form.cover = 'selected'
        }
      } catch (imgErr) {
        console.warn('封面下载失败:', imgErr)
        ElMessage.warning('封面自动下载失败，请手动上传')
      }
    }

    // 同步标签：只取前四个，本地不存在则直接创建
    const tagIds = await syncBangumiTags(subject)
    if (tagIds.length) form.tagIds = tagIds

    ElMessage.success('解析成功，信息已自动填入')
  } catch (err) {
    console.error('Bangumi 解析失败:', err)
    ElMessage.error(err.message || '解析失败，请检查网络连接')
  } finally {
    parsing.value = false
  }
}

// 同步标签：取 Bangumi 前四个标签，本地不存在则直接创建，返回标签 id 数组
async function syncBangumiTags(subject) {
  const names = (subject.tags || [])
    .slice(0, 4)
    .map(t => String(t.name || '').trim())
    .filter(Boolean)
  if (!names.length) return []

  await appStore.fetchTags() // 确保本地标签缓存最新
  const ids = []
  for (const name of names) {
    let tag = appStore.tags.find(t => t.name === name)
    if (!tag) {
      try {
        const res = await createTag(name)
        tag = res.data
      } catch (err) {
        console.warn('标签创建失败:', name, err)
        continue
      }
      await appStore.fetchTags() // 创建后刷新缓存，供后续标签判断
    }
    if (tag && tag.id != null && !ids.includes(tag.id)) ids.push(tag.id)
  }
  return ids
}

function addEpisode() {
  form.episodes.push(toEpisodeRow({
    epNo: String(form.episodes.length + 1),
    sort: form.episodes.length,
  }))
}

async function syncEpisodes() {
  const subjectId = extractSubjectId(form.bangumiUrl)
  if (!subjectId) {
    ElMessage.warning('请先填写有效的 Bangumi 地址')
    return
  }
  syncingEpisodes.value = true
  try {
    const list = await fetchSubjectEpisodes(subjectId)
    // 判定第一集是否为第0集（如 bgm.tv/subject/132734：官方从#0开始，Bangumi 录为 ep=1、sort=0）
    const mainList = list
      .filter(b => (b.type ?? 0) === 0)
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    let epOffset = 0
    const firstMain = mainList[0]
    if (firstMain) {
      const firstEp = Number(firstMain.ep)
      const firstSort = Number(firstMain.sort)
      // 主篇第一条 ep=0 或 sort=0 → 第一集是第0集，编号跟随官方从 0 开始
      if (firstEp === 0 || firstSort === 0) {
        epOffset = Number.isFinite(firstEp) ? -firstEp : 0
      }
    }
    let spIndex = 0
    const eps = list.map(bgm => {
      const isMain = (bgm.type ?? 0) === 0
      if (!isMain) spIndex++
      return toEpisodeRow(convertBangumiEpisode(bgm, isMain ? undefined : spIndex, isMain ? epOffset : 0))
    })
    // 重新分配 sort：正片在前（1..N），番外在后（N+1..），避免番外按 Bangumi 时间线插在正片之间
    const mainEps = eps.filter(e => /^\d+$/.test(String(e.epNo || '').trim()))
    const spEps = eps.filter(e => !/^\d+$/.test(String(e.epNo || '').trim()))
    mainEps.forEach((e, i) => { e.sort = i + 1 })
    spEps.forEach((e, i) => { e.sort = mainEps.length + i + 1 })
    form.episodes = [...mainEps, ...spEps]
    // 总集数只统计数字正片（番外不计入）
    if (mainEps.length) form.episode = mainEps.length
    ElMessage.success(`已同步 ${form.episodes.length} 集（含番外）`)
  } catch (err) {
    console.error('剧集同步失败:', err)
    ElMessage.error(err.message || '剧集同步失败，请检查网络')
  } finally {
    syncingEpisodes.value = false
  }
}

function handleFileChange(uploadFileObj) {
  const file = uploadFileObj.raw || uploadFileObj
  console.log('选择的文件:', file)
  coverFile.value = file
  coverPreview.value = URL.createObjectURL(file)
  form.cover = 'selected'
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    // 新增模式下获取预分配ID
    if (!props.isEdit && !form.id) {
      const res = await prepareAnime()
      form.id = res.data
    }

    // 上传封面
    console.log('coverFile:', coverFile.value)
    if (coverFile.value) {
      uploading.value = true
      const res = await uploadFile(coverFile.value, form.id)
      console.log('上传封面返回:', res)
      coverUrl.value = res.data
      uploading.value = false
    }

    const submitData = {
      ...form,
      coverUrl: coverUrl.value || form.coverUrl || undefined,
      tagIds: form.tagIds.length > 0 ? form.tagIds : undefined,
      episodes: form.episodes
        .filter(e => e.epNo != null && String(e.epNo).trim() !== '')
        .map(e => ({
          epNo: e.epNo,
          name: e.name || null,
          airDate: e.airDate || null,
          duration: e.duration ?? null,
          sort: e.sort ?? 0,
        })),
    }

    await props.onSubmit(submitData)
    ElMessage.success(props.isEdit ? '修改成功' : '提交成功')
  } catch (err) {
    console.error('提交失败:', err)
  } finally {
    submitting.value = false
    uploading.value = false
  }
}
</script>

<style lang="scss" scoped>
.anime-form {
  max-width: 1200px;
}

.form-body {
  display: flex;
  align-items: flex-start;
  gap: 32px;
}

.form-fields {
  flex: 1;
  min-width: 0;
}

.form-side {
  flex-shrink: 0;
  width: 260px;
  padding-left: 28px;
  border-left: 1px solid #f0e6dc;
}

.episode-form-item {
  margin-top: 8px;
}

@media (max-width: 1080px) {
  .form-body {
    flex-direction: column;
  }

  .form-side {
    width: 100%;
    padding-left: 0;
    border-left: none;
  }
}

.bangumi-url-row {
  display: flex;
  gap: 8px;

  .el-input { flex: 1; }
}

.bangumi-hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: #a8abb2;
}

.episode-editor {
  width: 100%;
}

.episode-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.cover-upload {
  .cover-preview {
    width: 220px;
    height: 293px;
    border: 2px dashed #ffd3ae;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background-size: cover;
    background-position: center;
    color: #9a8477;
    font-size: 16px;
    gap: 24px;
    transition: border-color 0.2s;
    overflow: hidden;

    &:hover { border-color: #ff8a5c; }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
}

.upload-tip {
  margin-top: 8px;
  font-size: 13px;
  color: #9a8477;
}

.upload-success { color: #5cbf95; }

.score-picker-panel {
  padding: 4px 0;
}

.score-picker-step {
  font-size: 12px;
  color: #9a8477;
  padding: 4px 12px;
}

.score-picker-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 12px;
}

.score-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  font-size: 15px;
  font-weight: 500;
  color: #9a8477;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #fff0e5;
    color: #ff8a5c;
  }

  &.active {
    background: #ff8a5c;
    color: #fff;
  }
}

.score-option-dec {
  width: 28px;
  height: 28px;
  font-size: 13px;
}
</style>
