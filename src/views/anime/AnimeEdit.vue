<template>
  <LoginGuard>
    <div class="page-container">
      <h1 class="page-title">编辑动漫</h1>
      <div v-if="loading" v-loading="loading" style="min-height:300px" />
      <AnimeForm
        v-else-if="anime"
        :initial-values="anime"
        :is-edit="true"
        submit-text="保存修改"
        :on-submit="handleSubmit"
      />
      <el-empty v-else description="动漫不存在" />
    </div>
  </LoginGuard>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAnimeById, updateAnime } from '@/api/anime'
import AnimeForm from '@/components/anime/AnimeForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const anime = ref(null)

async function fetchAnime() {
  loading.value = true
  try {
    const res = await getAnimeById(route.params.id)
    anime.value = res.data
  } catch { /* handled */ } finally {
    loading.value = false
  }
}

async function handleSubmit(data) {
  await updateAnime(data)
  router.push(`/anime/${route.params.id}`)
}

onMounted(fetchAnime)
</script>
