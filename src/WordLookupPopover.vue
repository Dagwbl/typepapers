<!-- Adapted from TypeWords WordLookupPopover.vue, GPL-3.0, 2026-12-20.
     Local dictionary entries replace the remote dictionary frames. -->
<script setup lang="ts">
import {nextTick,onMounted,onUnmounted,ref,watch} from 'vue'
import {Volume2,X} from 'lucide-vue-next'
import {closeWordLookup, wordLookupState} from './useWordLookup'
const emit=defineEmits(['play'])
const popover=ref<HTMLElement|null>(null)
function onDocumentClick(e: MouseEvent) {
  const popover = document.querySelector('.word-lookup-popover')
  if (popover && !popover.contains(e.target as Node)) {
    closeWordLookup()
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    closeWordLookup()
  }
}

function updatePopoverPosition() {
  if (!wordLookupState.visible || !popover.value) return
  const el = popover.value
  const rect = el.getBoundingClientRect()
  const padding = 8
  const left = Math.max(padding, Math.min(wordLookupState.x - rect.width / 2, window.innerWidth - rect.width - padding))
  let top = wordLookupState.y
  if (top + rect.height > window.innerHeight - padding) {
    top = wordLookupState.y - rect.height - 16
  }
  top = Math.max(padding, Math.min(top, window.innerHeight - rect.height - padding))
  el.style.left = `${left}px`
  el.style.top = `${top}px`
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', updatePopoverPosition)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', updatePopoverPosition)
})


watch(wordLookupState,()=>nextTick(updatePopoverPosition))
</script>
<template>
  <Teleport to="body">
    <div v-if="wordLookupState.visible" ref="popover" class="word-lookup-popover"
      role="dialog" aria-label="Word lookup" @click.stop>
      <div class="lookup-head">
        <b>{{wordLookupState.queryWord}}</b>
        <button title="Pronounce word" @click="emit('play',wordLookupState.queryWord)"><Volume2/></button>
        <button title="Close lookup" @click="closeWordLookup"><X/></button>
      </div>
      <p v-if="wordLookupState.loading">Looking up…</p>
      <p v-else-if="wordLookupState.notFound">{{wordLookupState.late?'Not among the common words. The full dictionary downloads once, when you are online. Then try this word again.':'No offline entry for this word.'}}</p>
      <template v-else>
        <small v-if="wordLookupState.data[0]">/{{wordLookupState.data[0]}}/ </small>
        <small v-if="wordLookupState.data[3]"> · {{wordLookupState.data[3]}}</small>
        <div class="definition" lang="zh">{{wordLookupState.data[1]}}</div>
        <div class="definition english">{{wordLookupState.data[2]}}</div>
      </template>
      <small>ECDICT · Offline</small>
    </div>
  </Teleport>
</template>
