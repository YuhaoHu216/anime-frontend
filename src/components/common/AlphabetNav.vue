<template>
  <div :class="['alphabet-nav', direction]">
    <button
      v-for="letter in allLetters"
      :key="letter"
      type="button"
      :class="['alphabet-letter', { active: letter === active, disabled: !letters.includes(letter) }]"
      :disabled="!letters.includes(letter)"
      @click="$emit('select', letter)"
    >
      {{ letter }}
    </button>
  </div>
</template>

<script setup>
const props = defineProps({
  // 当前存在的分组字母（用于置灰不存在的字母）
  letters: { type: Array, default: () => [] },
  // 当前激活的字母
  active: { type: String, default: '' },
  // vertical | horizontal
  direction: { type: String, default: 'vertical' },
})

defineEmits(['select'])

const allLetters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#']
</script>

<style lang="scss" scoped>
.alphabet-nav {
  display: flex;
  gap: 2px;
}

.alphabet-nav.vertical {
  flex-direction: column;
}

.alphabet-nav.horizontal {
  flex-direction: row;
  flex-wrap: wrap;
}

.alphabet-letter {
  width: 26px;
  height: 26px;
  border: none;
  background: transparent;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
  color: #9a8477;
  cursor: pointer;
  transition: all 0.2s;
  line-height: 26px;
  padding: 0;

  &:hover:not(.disabled) {
    background: #fff0e5;
    color: #ff8a5c;
  }

  &.active {
    background: #ff8a5c;
    color: #fff;
  }

  &.disabled {
    color: #d5cdc6;
    cursor: not-allowed;
  }
}
</style>
