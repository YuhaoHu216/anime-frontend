<template>
  <el-dialog :model-value="true" :title="isEdit ? '编辑追番记录' : '添加追番记录'" width="650px" @close="$emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <el-form-item label="动漫" prop="animeId">
        <el-select
          v-model="form.animeId"
          filterable
          remote
          reserve-keyword
          placeholder="输入番名模糊搜索"
          :remote-method="handleSearchAnime"
          :loading="searchLoading"
          style="width:100%"
        >
          <el-option
            v-for="item in animeOptions"
            :key="item.id"
            :label="item.nameCn"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="日期" prop="watchDate">
        <el-date-picker v-model="form.watchDate" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" style="width:100%" />
      </el-form-item>
      <el-form-item v-if="allEpisodes.length" label="剧集点选">
        <div class="ep-picker">
          <el-tooltip
            v-for="ep in allEpisodes"
            :key="ep.epNo"
            placement="top"
            :disabled="!hasEpInfo(ep)"
          >
            <template #content>
              <div class="ep-tip">
                <div class="ep-tip-title">第 {{ ep.epNo }} 集</div>
                <div v-if="ep.name" class="ep-tip-row">集名：{{ ep.name }}</div>
                <div v-if="ep.airDate" class="ep-tip-row">播出日期：{{ ep.airDate }}</div>
                <div v-if="epDurationText(ep)" class="ep-tip-row">时长：{{ epDurationText(ep) }}</div>
              </div>
            </template>
            <el-button
              :type="epButtonType(ep.epNo)"
              size="small"
              class="ep-chip"
              @click="toggleEp(ep.epNo)"
            >{{ ep.epNo }}</el-button>
          </el-tooltip>
        </div>
        <p class="ep-hint">
          点击勾选本次观看的剧集（可多选、含番外）；<span class="tip-watched">绿色</span>为之前已看过，<span class="tip-selected">橙色</span>为本次勾选
        </p>
      </el-form-item>
      <el-form-item v-else-if="form.animeId && episodesLoaded" label="剧集点选">
        <p class="ep-hint">该动漫暂无剧集数据，无法记录追番</p>
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.notes" type="textarea" :rows="2" placeholder="选填" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="$emit('close')">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { addWatchLog, updateWatchLog, getWatchProgress } from '@/api/watch'
import { searchAnime, getAnimeById } from '@/api/anime'
import { formatSecondsToDuration } from '@/utils/duration'

const props = defineProps({
  animeId: { type: Number, default: null },
  animeName: { type: String, default: '' },
  isEdit: { type: Boolean, default: false },
  initialValues: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close', 'saved'])

const formRef = ref(null)
const submitting = ref(false)

// 动漫远程搜索
const searchLoading = ref(false)
const animeOptions = ref([])
let searchTimer = null

// 如果从详情页进入（传入了 animeId + animeName），预填充选项
if (props.animeId && props.animeName) {
  animeOptions.value = [{ id: props.animeId, nameCn: props.animeName }]
}

async function handleSearchAnime(query) {
  if (!query) {
    animeOptions.value = props.animeId && props.animeName
      ? [{ id: props.animeId, nameCn: props.animeName }]
      : []
    return
  }
  clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    searchLoading.value = true
    try {
      const res = await searchAnime({ name: query, pageSize: 20 })
      animeOptions.value = (res.data?.rows || []).map(item => ({
        id: item.id,
        nameCn: item.nameCn,
      }))
      if (props.animeId && props.animeName) {
        const exists = animeOptions.value.some(o => o.id === props.animeId)
        if (!exists) {
          animeOptions.value.unshift({ id: props.animeId, nameCn: props.animeName })
        }
      }
    } catch {
      animeOptions.value = []
    } finally {
      searchLoading.value = false
    }
  }, 300)
}

const initWatchDate = props.initialValues.watchDate || ''
const form = reactive({
  animeId: props.animeId || props.initialValues.animeId || null,
  watchDate: initWatchDate,
  epStart: props.initialValues.epStart ?? null,
  epEnd: props.initialValues.epEnd ?? null,
  epCount: props.initialValues.epCount ?? 1,
  notes: props.initialValues.notes || '',
})

// ============ 剧集多选（联动剧集信息） ============
const episodes = ref([])
const episodesLoaded = ref(false)
const selectedEps = ref([]) // 本次勾选的集号（按 sort 顺序）
const watchedEpNos = ref([]) // 历史已看的集号（含番外）

// 全部剧集（含数字集 + 番外），按 sort 升序
const allEpisodes = computed(() => {
  return [...episodes.value].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
})

function sortOf(epNo) {
  const ep = episodes.value.find(e => String(e.epNo) === String(epNo))
  return ep?.sort ?? 0
}

function isSelected(epNo) {
  return selectedEps.value.includes(String(epNo))
}

function isWatched(epNo) {
  return watchedEpNos.value.includes(String(epNo))
}

function epButtonType(epNo) {
  if (isSelected(epNo)) return 'primary'
  if (isWatched(epNo)) return 'success'
  return 'default'
}

// 悬浮提示：某集时长文本（无时长返回空串）
function epDurationText(ep) {
  return formatSecondsToDuration(ep.duration)
}

// 悬浮提示：该集是否存在可展示的补充信息（集名/播出日期/时长）
function hasEpInfo(ep) {
  return !!(ep.name || ep.airDate || formatSecondsToDuration(ep.duration))
}

function toggleEp(epNo) {
  const no = String(epNo)
  const idx = selectedEps.value.indexOf(no)
  if (idx >= 0) {
    selectedEps.value.splice(idx, 1)
  } else {
    selectedEps.value.push(no)
    selectedEps.value.sort((a, b) => sortOf(a) - sortOf(b))
  }
  syncFormFromSelection()
}

// 由勾选结果回填 form 的起止集/集数
function syncFormFromSelection() {
  const numeric = selectedEps.value
    .filter(n => /^\d+$/.test(n))
    .map(n => parseInt(n, 10))
  if (numeric.length) {
    form.epStart = Math.min(...numeric)
    form.epEnd = Math.max(...numeric)
  } else {
    form.epStart = null
    form.epEnd = null
  }
  form.epCount = selectedEps.value.length || 1
}

// 编辑回填：从 epNos 或旧区间还原勾选
function initSelection() {
  const epNos = props.initialValues.epNos
  if (epNos) {
    selectedEps.value = epNos.split(',').map(s => s.trim()).filter(Boolean)
  } else if (props.initialValues.epStart && props.initialValues.epEnd) {
    const arr = []
    for (let i = props.initialValues.epStart; i <= props.initialValues.epEnd; i++) arr.push(String(i))
    selectedEps.value = arr
  }
  syncFormFromSelection()
}

// 选中动漫后加载剧集列表 + 历史已看集号
watch(
  () => form.animeId,
  async (id) => {
    episodes.value = []
    episodesLoaded.value = false
    selectedEps.value = []
    watchedEpNos.value = []
    if (!id) return
    try {
      const res = await getAnimeById(id)
      episodes.value = res.data?.episodes || []
      initSelection()
    } catch {
      episodes.value = []
    } finally {
      episodesLoaded.value = true
    }
    // 历史已看集号（失败不影响剧集点选）
    try {
      const prog = await getWatchProgress(id)
      watchedEpNos.value = prog.data?.watchedEpNos || []
    } catch {
      watchedEpNos.value = []
    }
  },
  { immediate: true },
)

const rules = {
  animeId: [{ required: true, message: '请选择动漫', trigger: 'change' }],
  watchDate: [{ required: true, message: '请选择日期', trigger: 'change' }],
}

function validateSelection() {
  if (selectedEps.value.length) return true
  if (!episodes.value.length) {
    ElMessage.warning('该动漫暂无剧集数据，无法记录追番')
  } else {
    ElMessage.warning('请勾选本次观看的剧集')
  }
  return false
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (!validateSelection()) return
  submitting.value = true
  try {
    const data = {
      ...form,
      epNos: selectedEps.value.length ? selectedEps.value.join(',') : null,
    }
    if (props.isEdit) {
      await updateWatchLog(props.initialValues.id, data)
    } else {
      await addWatchLog(data)
    }
    ElMessage.success(props.isEdit ? '修改成功' : '添加成功')
    emit('saved')
  } catch { /* handled */ } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.ep-hint {
  flex-basis: 100%;
  margin: 0 0 8px;
  font-size: 12px;
  color: #9a8477;
  line-height: 1.5;
}
.ep-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  .ep-chip {
    margin: 0;
    min-width: 32px;
  }
}
.tip-watched { color: #5cbf95; font-weight: 600; }
.tip-selected { color: #ff8a5c; font-weight: 600; }
.ep-tip {
  line-height: 1.6;
  font-size: 12px;
  .ep-tip-title {
    font-weight: 600;
    font-size: 13px;
  }
  .ep-tip-row {
    margin-top: 2px;
  }
}
</style>
