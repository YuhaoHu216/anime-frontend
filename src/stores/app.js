import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getTags } from '@/api/admin'

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref(false)
  const mobileDrawerVisible = ref(false)
  const tags = ref([])

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setMobileDrawer(val) {
    mobileDrawerVisible.value = val
  }

  async function fetchTags() {
    const res = await getTags()
    tags.value = res.data || []
  }

  return { sidebarCollapsed, mobileDrawerVisible, tags, toggleSidebar, setMobileDrawer, fetchTags }
})
