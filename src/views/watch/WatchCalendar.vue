<template>
  <LoginGuard>
    <div class="page-container">
    <h1 class="page-title">追番日历</h1>
    <el-calendar v-model="currentDate">
      <template #date-cell="{ data }">
        <div class="cal-day" :class="{ 'has-record': datesWithLogs.includes(data.day) }" @click="handleDateClick(data.day)">
          {{ data.day.split('-')[2] }}
        </div>
      </template>
    </el-calendar>

    <!-- 当日记录 -->
    <el-dialog v-model="showDialog" :title="`${selectedDate} 追番记录`" width="600px">
      <div v-if="dayLogs.length > 0">
        <div v-for="log in dayLogs" :key="log.id" class="log-item">
          <strong>{{ log.animeNameCn }}</strong>
          <span>E{{ log.epStart }}-E{{ log.epEnd }} ({{ log.epCount }}集)</span>
          <span v-if="log.notes" class="log-note">{{ log.notes }}</span>
        </div>
      </div>
      <el-empty v-else description="当日暂无记录" />
    </el-dialog>
  </div>
  </LoginGuard>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { getWatchCalendar, getWatchLogsByDate } from '@/api/watch'
import LoginGuard from '@/components/common/LoginGuard.vue'

const currentDate = ref(new Date())
const datesWithLogs = ref([])
const selectedDate = ref('')
const showDialog = ref(false)
const dayLogs = ref([])

async function fetchCalendar(year, month) {
  try {
    const res = await getWatchCalendar(year, month)
    datesWithLogs.value = (res.data || []).map(d => {
      if (typeof d === 'string') return d
      return d
    })
  } catch { /* ignore */ }
}

async function handleDateClick(day) {
  selectedDate.value = day
  try {
    const res = await getWatchLogsByDate(day)
    dayLogs.value = res.data || []
  } catch { dayLogs.value = [] }
  showDialog.value = true
}

watch(currentDate, (val) => {
  fetchCalendar(val.getFullYear(), val.getMonth() + 1)
})

onMounted(() => {
  const now = new Date()
  fetchCalendar(now.getFullYear(), now.getMonth() + 1)
})
</script>

<style lang="scss" scoped>
.cal-day {
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background .2s;
  &:hover { background: #ecf5ff; }
}

.has-record {
  background: #ecf5ff;
  font-weight: 700;
  color: #409eff;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
}

.log-item {
  padding: 12px;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  gap: 12px;
  align-items: center;
}

.log-note {
  color: #909399;
  font-size: 13px;
}
</style>
