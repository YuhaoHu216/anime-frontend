<template>
  <LoginGuard>
    <div class="page-container">
      <h1 class="page-title">提交动漫</h1>
      <AnimeForm :submit-text="'提交审核'" :on-submit="handleSubmit" />
    </div>
  </LoginGuard>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { submitAnime } from '@/api/anime'
import AnimeForm from '@/components/anime/AnimeForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const router = useRouter()

async function handleSubmit(data) {
  await submitAnime(data)
  router.push('/anime')
}
</script>
