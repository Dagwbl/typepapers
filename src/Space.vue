<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering.
     The space between two words. When it is the next key, the caret fills it. -->
<script setup lang="ts">
defineProps<{isWrong?: boolean, isWait?: boolean}>()
</script>

<template>
  <span class="gap"><span v-if="isWait" class="caret caret-space" aria-hidden="true"></span><span v-else-if="isWrong" class="space-missed"></span></span>
</template>
