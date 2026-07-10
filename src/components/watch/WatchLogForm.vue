<template>
  <el-dialog :model-value="true" :title="isEdit ? '编辑追番记录' : '添加追番记录'" width="500px" @close="$emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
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
      <el-row :gutter="12">
        <el-col :span="8">
          <el-form-item label="起始集" prop="epStart">
            <el-input-number v-model="form.epStart" :min="1" controls-position="right" style="width:100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="结束集" prop="epEnd">
            <el-input-number v-model="form.epEnd" :min="1" controls-position="right" style="width:100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="集数" prop="epCount">
            <el-input-number v-model="form.epCount" :min="1" controls-position="right" style="width:100%" />
          </el-form-item>
        </el-col>
      </el-row>
      <p class="ep-hint">提示：起止集修改后集数自动计算；如结束集为OVA、OAD等特殊集数无法用数字表示，请在下方备注中说明</p>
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
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { addWatchLog, updateWatchLog } from '@/api/watch'
import { searchAnime } from '@/api/anime'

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
      // 保留当前预选的动漫（如果不在搜索结果中）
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
  epStart: props.initialValues.epStart || 1,
  epEnd: props.initialValues.epEnd || 1,
  epCount: props.initialValues.epCount || 1,
  notes: props.initialValues.notes || '',
})

// 自动计算集数：epCount = epEnd - epStart + 1
watch(
  () => [form.epStart, form.epEnd],
  ([start, end]) => {
    if (start && end && end >= start) {
      form.epCount = end - start + 1
    }
  },
)

const rules = {
  animeId: [{ required: true, message: '请选择动漫', trigger: 'change' }],
  watchDate: [{ required: true, message: '请选择日期', trigger: 'change' }],
  epStart: [{ required: true, message: '请输入', trigger: 'blur' }],
  epEnd: [{ required: true, message: '请输入', trigger: 'blur' }],
  epCount: [{ required: true, message: '请输入', trigger: 'blur' }],
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const data = { ...form }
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
  margin: -8px 0 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
