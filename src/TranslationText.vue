<!-- A translation, or what stands in for it: the one-time question, a wait, or a problem. -->
<script setup>
defineProps({state:String,text:String,language:String})
const emit=defineEmits(['allow','retry'])
</script>
<template>
<span class="translation" :class="state" role="status" @click.stop>
  <template v-if="state==='ask'">Translations come from MyMemory, which receives the text online. Not for confidential papers. <button @click="emit('allow')">Translate</button></template>
  <template v-else-if="state==='wait'"><span aria-label="Translating">…</span></template>
  <template v-else-if="state==='error'">{{text}} <button @click="emit('retry')">Retry</button></template>
  <span v-else :lang="language">{{text}}</span>
</span>
</template>
