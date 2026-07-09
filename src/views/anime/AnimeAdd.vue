<template>
  <LoginGuard>
    <div class="page-container">
      <h1 class="page-title">{{ userStore.isAdmin ? '添加动漫' : '提交动漫' }}</h1>
      <AnimeForm :submit-text="userStore.isAdmin ? '添加' : '提交审核'" :on-submit="handleSubmit" />
    </div>
  </LoginGuard>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { addAnime, submitAnime } from '@/api/anime'
import { useUserStore } from '@/stores/user'
import AnimeForm from '@/components/anime/AnimeForm.vue'
import LoginGuard from '@/components/common/LoginGuard.vue'

const router = useRouter()
const userStore = useUserStore()

async function handleSubmit(data) {
  if (userStore.isAdmin) {
    await addAnime(data)
  } else {
    await submitAnime(data)
  }
  router.push('/anime')
}
</script>
