<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering.
     The space between two words. When it is the next key, the caret fills it. -->
<script setup lang="ts">
defineProps<{wrong?: string, isWait?: boolean}>()
</script>

<template>
  <span v-if="wrong" :class="isWait ? 'caret input-wrong' : 'input-missed'">{{ wrong === ' ' ? '\u00a0' : wrong }}</span>
  <span v-else class="gap"><span v-if="isWait" class="caret caret-space" aria-hidden="true"></span></span>
</template>
