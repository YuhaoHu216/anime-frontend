<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" class="anime-form">
    <el-row :gutter="20">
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

    <el-row :gutter="20">
      <el-col :span="12">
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
      <el-col :span="6">
        <el-form-item label="评分" prop="bangumiScore">
          <el-input v-model="form.bangumiScore" placeholder="如：8.5" />
        </el-form-item>
      </el-col>
      <el-col :span="6">
        <el-form-item label="总集数" prop="episode">
          <el-input-number v-model="form.episode" :min="0" placeholder="集数" controls-position="right" style="width:100%" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-form-item label="官网" prop="officialWebsite">
      <el-input v-model="form.officialWebsite" placeholder="选填" />
    </el-form-item>

    <el-form-item label="Bangumi地址" prop="bangumiUrl">
      <el-input v-model="form.bangumiUrl" placeholder="必填，如 https://bangumi.tv/subject/123456" />
    </el-form-item>

    <el-form-item label="简介" prop="description">
      <el-input v-model="form.description" type="textarea" :rows="4" placeholder="必填" />
    </el-form-item>

    <el-form-item label="标签" prop="tagIds">
      <el-select v-model="form.tagIds" multiple placeholder="选择标签" filterable>
        <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.id" />
      </el-select>
    </el-form-item>

    <el-form-item label="封面" prop="cover">
      <div class="cover-upload">
        <el-upload
          :auto-upload="false"
          :show-file-list="false"
          accept="image/*"
          :on-change="handleFileChange"
        >
          <div class="cover-preview" :style="coverStyle">
            <img v-if="coverPreview" :src="coverPreview" alt="封面预览" />
            <el-icon v-else :size="32"><Plus /></el-icon>
            <span v-if="!coverPreview">点击选择封面</span>
          </div>
        </el-upload>
        <p v-if="uploading" class="upload-tip">上传中...</p>
        <p v-if="coverUrl && !uploading" class="upload-tip upload-success">封面已就绪</p>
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
import { useAppStore } from '@/stores/app'
import { prepareAnime } from '@/api/anime'
import { uploadFile } from '@/api/file'
import { getFileUrl } from '@/api/file'

const props = defineProps({
  initialValues: { type: Object, default: () => ({}) },
  isEdit: { type: Boolean, default: false },
  submitText: { type: String, default: '提交' },
  onSubmit: { type: Function, required: true },
})

const appStore = useAppStore()
const tags = computed(() => appStore.tags)

const formRef = ref(null)
const submitting = ref(false)
const uploading = ref(false)
const coverFile = ref(null)
const coverPreview = ref('')
const coverUrl = ref('')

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
})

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
  }
}, { immediate: true })

const coverStyle = computed(() => ({
  backgroundImage: coverPreview.value ? `url(${coverPreview.value})` : 'none',
}))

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
  max-width: 800px;
}

.cover-upload {
  .cover-preview {
    width: 180px;
    height: 240px;
    border: 2px dashed #dcdfe6;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background-size: cover;
    background-position: center;
    color: #909399;
    font-size: 13px;
    gap: 4px;
    transition: border-color 0.2s;
    overflow: hidden;

    &:hover { border-color: #409eff; }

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
  color: #909399;
}

.upload-success { color: #67c23a; }
</style>
