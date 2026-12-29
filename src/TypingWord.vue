<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering. -->
<script setup lang="ts">
import { computed } from 'vue'
import { veiled } from './hiding.mjs'
const props = defineProps<{
  word: {word:string, input:string, type:string}
  isTyping: boolean
  isHighLight?: boolean
  dictation?: boolean
  veil?: [number, number] | null  // hidden part of the word, as offsets in it
  ignoreCase?: boolean
  wrong?: string
  misses?: Record<string, string>
}>()

const classNames = computed(() => [
  props.dictation && props.word.type === 'word' ? 'hide' : '',
  props.isHighLight && props.word.type === 'word' ? 'highlight-word' : '',
])

const parts = computed(() => {
  const {word, input} = props.word
  const t: {type:string, val:string}[] = []
  const misses = props.misses || {}
  const right = input.length >= word.length && !props.wrong ? 'word-complete' : 'input-right'
  for (let i = 0; i < input.length; i++) {
    const miss = misses[i] != null, type = miss ? 'input-missed' : right, val = misses[i] ?? input[i]
    if (!miss && t.at(-1)?.type === type) t.at(-1).val += val
    else t.push({ type, val })
  }
  // word-end holds the caret, which sits before the first untyped letter.
  if (input.length < word.length) t.push({ type: 'word-end', val: word.slice(input.length) })
  return t
})
// The untyped letters after the next one, hidden or not.
const rest = computed(() => {
  const {word, input} = props.word
  return veiled(word.slice(input.length + 1), input.length + 1, props.veil)
})
const nextHidden = computed(() => !!props.veil && props.veil[0] <= props.word.input.length && props.veil[1] > props.word.input.length)
</script>
<template>
  <template v-for="(item, i) in parts" :key="item.type + i">
    <!-- The key makes a new caret for every keystroke, so its blink starts over. In dictation the
         letters are hidden, so the caret is a bar beside them. -->
    <span v-if="item.type === 'word-end'" class="word-end">
      <span v-if="wrong" class="caret input-wrong">{{ wrong === ' ' ? '\u00a0' : wrong }}</span>
      <span v-else-if="isTyping && dictation" :key="item.val.length" class="caret caret-bar" aria-hidden="true"></span>
      <span :class="classNames" :aria-hidden="dictation?true:null"><span v-if="!wrong" :key="item.val.length" :class="{caret: isTyping && !dictation, veil: nextHidden}">{{ item.val[0] }}</span><span v-for="([text, hidden], n) in rest" :key="n" :class="{veil: hidden}">{{ text }}</span></span>
    </span>
    <span v-else :class="item.type">{{ item.type === 'input-missed' && item.val === ' ' ? '\u00a0' : item.val }}</span>
  </template>
</template>
