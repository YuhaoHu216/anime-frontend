<template>
  <el-dialog :model-value="true" :title="isEdit ? '编辑收藏夹' : '新建收藏夹'" width="440px" @close="$emit('close')">
    <el-alert
      v-if="isDefaultCol"
      type="info"
      :closable="false"
      title="默认收藏夹名称不可修改，仅可设置公开/私密"
      style="margin-bottom: 16px"
    />
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" placeholder="收藏夹名称" :disabled="isDefaultCol" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="2" placeholder="选填" />
      </el-form-item>
      <el-row :gutter="12">
        <el-col :span="12">
          <el-form-item label="排序" prop="sortOrder">
            <el-input-number v-model="form.sortOrder" :min="0" controls-position="right" style="width:100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="公开" prop="isPublic">
            <el-switch v-model="form.isPublic" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="$emit('close')">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  isEdit: { type: Boolean, default: false },
  initialValues: { type: Object, default: () => ({}) },
  onSubmit: { type: Function, required: true },
})

const emit = defineEmits(['close'])

// 默认收藏夹：仅可设置公开/私密，名称不可修改
const isDefaultCol = computed(() => props.isEdit && !!props.initialValues.isDefault)

const formRef = ref(null)
const submitting = ref(false)

const form = reactive({
  name: props.initialValues.name || '',
  description: props.initialValues.description || '',
  isPublic: props.initialValues.isPublic ?? false,
  sortOrder: props.initialValues.sortOrder ?? 0,
})

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const data = { ...form }
    if (props.isEdit) data.id = props.initialValues.id
    await props.onSubmit(data)
    ElMessage.success(props.isEdit ? '修改成功' : '创建成功')
    emit('close')
  } catch { /* handled */ } finally {
    submitting.value = false
  }
}
</script>
