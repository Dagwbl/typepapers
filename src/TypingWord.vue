<!-- Adapted from zyronon/TypeWords, GPL-3.0, 2026-12-20. Local Vue settings and template rendering. -->
<script setup lang="ts">
import Space from './Space.vue'
import { computed } from 'vue'
const props = defineProps<{
  word: {word:string, input:string, type:string}
  isTyping: boolean
  isHighLight?: boolean
  dictation?: boolean
  ignoreCase?: boolean
}>()
function compare(a: string, b: string) {
  return props.ignoreCase ? a.toLowerCase() === b.toLowerCase() : a === b
}

const isHide = computed(() => {
  if (props.dictation && props.word.type === 'word') return 'hide'
  return ''
})

const isHighLight = computed(() => {
  if (props.isHighLight && props.word.type === 'word') return 'highlight-word'
  return ''
})

const classNames = computed(() => {
  return [isHide.value, isHighLight.value]
})

const list = computed(() => {
  let t = []
  let right = ''
  let wrong = ''
  if (props.word.input.length) {
    if (props.word.input.length === props.word.word.length) {
      if (
        props.ignoreCase
          ? props.word.input.toLowerCase() === props.word.word.toLowerCase()
          : props.word.input === props.word.word
      ) {
        t.push({ type: 'word-complete', val: props.word.input })
        return t
      }
    }
    props.word.input.split('').forEach((k, i) => {
      if (k === ' ') {
        right = wrong = ''
        t.push({ type: 'space' })
      } else {
        if (compare(k, props.word.word[i])) {
          right += k
          wrong = ''
          if (t.length) {
            let last = t[t.length - 1]
            if (last.type === 'input-right') {
              last.val = right
            } else {
              t.push({ type: 'input-right', val: right })
            }
          } else {
            t.push({ type: 'input-right', val: right })
          }
        } else {
          wrong += k
          right = ''
          if (t.length) {
            let last = t[t.length - 1]
            if (last.type === 'input-wrong') {
              last.val = wrong
            } else {
              t.push({ type: 'input-wrong', val: wrong })
            }
          } else {
            t.push({ type: 'input-wrong', val: wrong })
          }
        }
      }
    })
    if (props.word.input.length < props.word.word.length) {
      t.push({ type: 'word-end', val: props.word.word.slice(props.word.input.length) })
    }
  } else {
    //word-end这个class用于光标定位，光标会定位到第一个word-end的位置
    t.push({ type: 'word-end', val: props.word.word })
  }
  return t
})


</script>
<template>
  <template v-for="(item,i) in list" :key="i">
    <Space v-if="item.type==='space'" :is-wrong="true"/>
    <span v-else :class="[item.type, item.type==='word-end' && classNames]">{{ item.val }}</span>
  </template>
</template>
<style scoped>
.input-right,.word-complete {color:var(--accent)}
.input-wrong {color:var(--red);background:var(--bad)}
.hide {opacity:0}
</style>
