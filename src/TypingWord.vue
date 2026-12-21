<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering.
     The accepted input is always a correct prefix of the word. A wrong key shows at the caret
     until it is replaced by the right one or cleared with Backspace. -->
<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{
  word: {word:string, input:string, type:string}
  isTyping: boolean
  isHighLight?: boolean
  dictation?: boolean
  ignoreCase?: boolean
  wrong?: string
  attempt?: number
}>()

const classNames = computed(() => [
  props.dictation && props.word.type === 'word' ? 'hide' : '',
  props.isHighLight && props.word.type === 'word' ? 'highlight-word' : '',
])

const parts = computed(() => {
  const {word, input} = props.word
  const t: {type:string, val:string}[] = []
  if (input.length) t.push({ type: input.length >= word.length && !props.wrong ? 'word-complete' : 'input-right', val: input })
  if (props.wrong) t.push({ type: 'input-wrong', val: props.wrong })
  // word-end positions the caret: it sits before the first untyped letter.
  if (input.length < word.length) t.push({ type: 'word-end', val: word.slice(input.length) })
  return t
})
</script>
<template>
  <template v-for="item in parts" :key="item.type === 'input-wrong' ? 'wrong' + attempt : item.type">
    <span v-if="item.type === 'input-wrong'" class="input-wrong" :class="{blank: item.val === ' '}">{{ item.val === ' ' ? '\u00a0' : item.val }}</span>
    <span v-else :class="[item.type, item.type === 'word-end' && classNames]">{{ item.val }}</span>
  </template>
</template>
