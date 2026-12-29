<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering.
     Wrong keys stay in place in red (misses: index in the word -> key typed). With "stop at a
     wrong key" on, a wrong key shows at the caret until it is replaced or cleared with Backspace. -->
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
  attempt?: number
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
    const miss = misses[i] != null, type = miss ? 'input-missed' : right, val = miss ? misses[i] : input[i]
    if (!miss && t.at(-1)?.type === type) t.at(-1).val += val
    else t.push({ type, val })
  }
  if (props.wrong) t.push({ type: 'input-wrong', val: props.wrong })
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
  <template v-for="(item, i) in parts" :key="item.type === 'input-wrong' ? 'wrong' + attempt : item.type + i">
    <span v-if="item.type === 'input-missed'" class="input-missed">{{ item.val === ' ' ? '\u00a0' : item.val }}</span>
    <span v-else-if="item.type === 'input-wrong'" class="input-wrong" :class="{blank: item.val === ' '}">{{ item.val === ' ' ? '\u00a0' : item.val }}</span>
    <!-- The key makes a new caret for every keystroke, so its blink starts over. In dictation the
         letters are hidden, so the caret is a bar beside them. -->
    <span v-else-if="item.type === 'word-end'" class="word-end"><span v-if="isTyping && dictation" :key="item.val.length" class="caret caret-bar" aria-hidden="true"></span><span :class="classNames" :aria-hidden="dictation?true:null"><span :key="item.val.length" :class="{caret: isTyping && !dictation, veil: nextHidden}">{{ item.val[0] }}</span><span v-for="([text, hidden], n) in rest" :key="n" :class="{veil: hidden}">{{ text }}</span></span></span>
    <span v-else :class="item.type">{{ item.val }}</span>
  </template>
</template>
