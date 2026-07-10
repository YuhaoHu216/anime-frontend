<template>
  <div class="welcome-banner">
    <div class="banner-content">
      <div class="greeting-row">
        <el-icon class="greeting-icon" :size="28">
          <Sunny v-if="greetingTime === 'morning'" />
          <Sunny v-else-if="greetingTime === 'afternoon'" />
          <Moon v-else />
        </el-icon>
        <h2 class="greeting-text">
          <template v-if="username">
            {{ greetingText }}，{{ username }}！
          </template>
          <template v-else>
            欢迎来到动漫追番
          </template>
        </h2>
      </div>
      <p class="subtitle">
        <template v-if="username">
          今天看番了吗？📺
        </template>
        <template v-else>
          记录你的追番之旅，发现更多精彩动漫
        </template>
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Sunny, Moon } from '@element-plus/icons-vue'
import { getGreetingTime, getGreetingText } from '@/utils/date'

const props = defineProps({
  username: { type: String, default: '' },
})

const greetingTime = computed(() => getGreetingTime())
const greetingText = computed(() => getGreetingText())
</script>

<style lang="scss" scoped>
.welcome-banner {
  background: linear-gradient(135deg, #e8f4fd 0%, #f0f7ff 100%);
  border-radius: 12px;
  padding: 28px 32px;
  border: 1px solid #dce8f5;
}

.banner-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.greeting-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.greeting-icon {
  color: #409eff;
  flex-shrink: 0;
}

.greeting-text {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.subtitle {
  font-size: 15px;
  color: #606266;
  margin: 0;
  padding-left: 40px;
}

@media (max-width: 768px) {
  .welcome-banner {
    padding: 20px 16px;
  }
  .greeting-text {
    font-size: 18px;
  }
  .subtitle {
    font-size: 14px;
    padding-left: 0;
  }
}
</style>
