<template>
  <div v-loading="loading" class="heatmap-wrapper">
    <el-card shadow="hover" class="heatmap-card">
      <template #header>
        <div class="heatmap-header-bar">
          <span class="heatmap-title">追番记录</span>
          <div class="year-selector">
            <el-select
              v-if="showRecent"
              :model-value="year"
              class="year-select"
              @change="onRangeChange"
            >
              <el-option label="近一年" value="recent" />
              <el-option v-for="y in yearOptions" :key="y" :label="y" :value="y" />
            </el-select>
            <template v-else>
              <el-button
                :icon="ArrowLeft"
                :disabled="year <= minYear"
                size="small"
                text
                @click="prevYear"
              />
              <span class="year-label">{{ year }}</span>
              <el-button
                :icon="ArrowRight"
                :disabled="year >= maxYear"
                size="small"
                text
                @click="nextYear"
              />
            </template>
          </div>
        </div>
      </template>

      <!-- 热力图：始终渲染 -->
      <div class="heatmap-scroll">
        <!-- 月份标签行 -->
        <div class="heatmap-header">
          <div class="day-labels-spacer" />
          <div class="month-labels-row" :style="{ width: gridWidth + 'px' }">
            <span
              v-for="(ml, i) in monthStyles"
              :key="i"
              class="month-label"
              :style="{ left: ml.left + 'px' }"
            >
              {{ ml.label }}
            </span>
          </div>
        </div>

        <!-- 主体：星期标签 + 方格矩阵 -->
        <div class="heatmap-body">
          <div class="day-labels-col">
            <span
              v-for="(item, i) in dayLabels"
              :key="i"
              class="day-label"
              :class="{ muted: !item }"
            >{{ item || '&nbsp;' }}</span>
          </div>
          <div class="heatmap-grid">
            <div v-for="(week, wi) in heatmapData.weeks" :key="wi" class="heatmap-week">
              <el-tooltip
                v-for="(cell, di) in week"
                :key="di"
                :content="cell ? `${cell.date}  ${cell.count} 集` : ''"
                :disabled="!cell"
                placement="top"
                :show-after="200"
              >
                <div
                  class="heatmap-cell"
                  :class="{ future: !cell, clickable: isCellClickable(cell) }"
                  :style="{ backgroundColor: getCellColor(cell) }"
                  @click="handleCellClick(cell)"
                />
              </el-tooltip>
            </div>
          </div>
        </div>
      </div>

      <!-- 图例 -->
      <div class="heatmap-legend">
        <span class="legend-text">少</span>
        <span
          v-for="(color, i) in HEAT_COLORS"
          :key="i"
          class="legend-cell"
          :style="{ backgroundColor: color }"
        />
        <span class="legend-text">多</span>
      </div>
    </el-card>

    <!-- 当日追番记录弹窗 -->
    <el-dialog v-model="dialogVisible" :title="`${selectedDate} 追番记录`" width="600px">
      <div v-loading="dialogLoading" class="day-log-body">
        <div v-if="dayLogs.length > 0">
          <div v-for="log in dayLogs" :key="log.id" class="day-log-item">
            <strong>{{ log.animeNameCn }}</strong>
            <span>{{ formatEpList(log) }}（{{ log.epCount }}集）</span>
            <span v-if="log.notes" class="day-log-note">{{ log.notes }}</span>
          </div>
        </div>
        <el-empty v-else description="当日暂无记录" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { HEAT_COLORS, getAvailableYears, formatEpList } from '@/utils/date'

const CELL_SIZE = 13
const CELL_GAP = 3
const CELL_STEP = CELL_SIZE + CELL_GAP

const props = defineProps({
  heatmapData: { type: Object, default: () => ({ weeks: [], monthLabels: [] }) },
  year: { type: [Number, String], required: true },
  loading: { type: Boolean, default: false },
  showRecent: { type: Boolean, default: false },
  availableYears: { type: Array, default: null },
  // 按日期拉取当日记录的函数，契约：返回 Promise，resolve 已解包的日志数组；不传则格子不可点、无弹窗
  fetchDayLogs: { type: Function, default: null },
})

// 当日追番记录弹窗
const dialogVisible = ref(false)
const selectedDate = ref('')
const dayLogs = ref([])
const dialogLoading = ref(false)

// 仅当有记录且注入了数据源时可点击
function isCellClickable(cell) {
  return !!(cell && cell.count > 0 && props.fetchDayLogs)
}

async function handleCellClick(cell) {
  if (!isCellClickable(cell) || dialogLoading.value) return
  selectedDate.value = cell.date
  dialogVisible.value = true
  dialogLoading.value = true
  try {
    dayLogs.value = await props.fetchDayLogs(cell.date)
  } catch {
    dayLogs.value = []
  } finally {
    dialogLoading.value = false
  }
}

const emit = defineEmits(['year-change'])

// 年份选项：优先使用父组件传入的有数据年份，未传时回退到默认年份列表
const yearOptions = computed(() => props.availableYears ?? getAvailableYears())
const minYear = computed(() => yearOptions.value[yearOptions.value.length - 1])
const maxYear = computed(() => yearOptions.value[0])

function prevYear() {
  if (props.year > minYear) emit('year-change', props.year - 1)
}
function nextYear() {
  if (props.year < maxYear) emit('year-change', props.year + 1)
}

// 下拉选择（近一年 / 年份）
function onRangeChange(value) {
  emit('year-change', value)
}

// 格子背景色：无记录（count 为 0）显示纯白，有记录按等级取色
function getCellColor(cell) {
  if (!cell) return 'transparent'
  if (cell.count === 0) return 'rgb(239, 242, 245)'
  return HEAT_COLORS[cell.level]
}

// 星期标签：周一至周日，只标注一三五
const dayLabels = ['一', '', '三', '', '五', '', '日']

// 估算月份标签文字宽度（11px 字体：数字/斜杠约 6px，中文约 11px）
function estimateLabelWidth(label) {
  let width = 0
  for (const ch of label) {
    width += /[0-9/]/.test(ch) ? 6 : 11
  }
  return width
}

// 月份标签定位：默认跟随所在列，若与上一个标签重叠则向右避让，保证文字不重叠（不跳过任何月份）
const monthStyles = computed(() => {
  if (!props.heatmapData.monthLabels) return []
  let rightEdge = 0
  return props.heatmapData.monthLabels.map((ml) => {
    const ideal = ml.colIndex * CELL_STEP
    const left = Math.max(ideal, rightEdge)
    rightEdge = left + estimateLabelWidth(ml.label) + 8
    return { label: ml.label, left }
  })
})

// 网格总宽度
const gridWidth = computed(() => {
  const len = props.heatmapData.weeks?.length || 0
  return len > 0 ? len * CELL_STEP - CELL_GAP : 0
})
</script>

<style lang="scss" scoped>
.heatmap-wrapper {
  position: relative;
}

.heatmap-card {
  :deep(.el-card__header) {
    padding: 14px 20px;
  }
  :deep(.el-card__body) {
    padding: 12px 20px 20px;
  }
}

.heatmap-header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.heatmap-title {
  font-size: 16px;
  font-weight: 600;
  color: #5c4b55;
}

.year-selector {
  display: flex;
  align-items: center;
  gap: 4px;
}

.year-label {
  font-size: 15px;
  font-weight: 600;
  color: #5c4b55;
  min-width: 48px;
  text-align: center;
  user-select: none;
}

.year-select {
  width: 112px;
}

/* 横向滚动容器 */
.heatmap-scroll {
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 4px;
}

/* 月份标签 */
.heatmap-header {
  display: flex;
  margin-bottom: 4px;
}

.day-labels-spacer {
  width: 28px;
  flex-shrink: 0;
}

.month-labels-row {
  position: relative;
  height: 18px;
  flex-shrink: 0;
}

.month-label {
  position: absolute;
  top: 0;
  font-size: 11px;
  color: #9a8477;
  white-space: nowrap;
}

/* 主体 */
.heatmap-body {
  display: flex;
}

.day-labels-col {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 28px;
  flex-shrink: 0;
  padding-top: 1px;
}

.day-label {
  height: 13px;
  line-height: 13px;
  font-size: 11px;
  color: #9a8477;
  &.muted {
    color: transparent;
  }
}

/* 方格矩阵 */
.heatmap-grid {
  display: flex;
  gap: 3px;
}

.heatmap-week {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.heatmap-cell {
  width: 13px;
  height: 13px;
  border-radius: 3px;
  cursor: default;
  flex-shrink: 0;
  outline: 1px solid rgba(27, 31, 35, 0.06);
  outline-offset: -1px;
  transition: outline 0.1s;

  &:not(.future):hover {
    outline: 1.5px solid rgba(27, 31, 35, 0.3);
    outline-offset: -1px;
  }

  &.future {
    cursor: default;
    outline: none;
  }

  &.clickable {
    cursor: pointer;
  }
}

/* 图例 */
.heatmap-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  margin-top: 8px;
}

.legend-text {
  font-size: 11px;
  color: #9a8477;
  margin: 0 2px;
}

.legend-cell {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  outline: 1px solid rgba(27, 31, 35, 0.06);
  outline-offset: -1px;
}

/* 当日追番记录弹窗 */
.day-log-body {
  min-height: 120px;
}

.day-log-item {
  padding: 12px;
  border-bottom: 1px solid #f5e6dc;
  display: flex;
  gap: 12px;
  align-items: center;
}

.day-log-note {
  color: #9a8477;
  font-size: 13px;
}

@media (max-width: 768px) {
  .heatmap-card {
    :deep(.el-card__body) {
      padding: 8px 12px 16px;
    }
  }

  .heatmap-cell {
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }

  .year-label {
    font-size: 14px;
    min-width: 40px;
  }

  .year-select {
    width: 104px;
  }
}
</style>
