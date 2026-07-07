<template>
  <el-dialog :model-value="true" :title="isEdit ? '编辑追番记录' : '添加追番记录'" width="500px" @close="$emit('close')">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="动漫">
        <el-input :model-value="animeName" disabled />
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
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { addWatchLog, updateWatchLog } from '@/api/watch'

const props = defineProps({
  animeId: { type: Number, default: null },
  animeName: { type: String, default: '' },
  isEdit: { type: Boolean, default: false },
  initialValues: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close', 'saved'])

const formRef = ref(null)
const submitting = ref(false)

const initWatchDate = props.initialValues.watchDate || ''
const form = reactive({
  animeId: props.animeId || props.initialValues.animeId || null,
  watchDate: initWatchDate,
  epStart: props.initialValues.epStart || 1,
  epEnd: props.initialValues.epEnd || 1,
  epCount: props.initialValues.epCount || 1,
  notes: props.initialValues.notes || '',
})

const rules = {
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
    const data = { ...form, animeId: form.animeId || props.animeId }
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
