<!-- Adapted from TypeWords PracticeLayout.vue, GPL-3.0, 2026-12-20.
     Keep the toolbar mounted and the typing surface stable while focusing. -->
<script setup>
import {useShortcuts} from './useShortcuts.js'
const {keyHint}=useShortcuts()
import {ref,onUnmounted} from 'vue'
import {Minimize2} from 'lucide-vue-next'
const props=defineProps({concise:Boolean,progress:Number})
const emit=defineEmits(['exit'])
const visible=ref(false)
let timer
function wake(){
  if(!props.concise)return
  visible.value=true
  clearTimeout(timer)
  timer=setTimeout(()=>visible.value=false,2300)
}
function hide(){visible.value=false}
onUnmounted(()=>clearTimeout(timer))
defineExpose({hide})
</script>
<template>
<div id="PracticeArea" :class="{concise,'footer-hide':concise&&!visible}" @pointermove="wake">
  <slot name="header"/>
  <div v-if="concise" class="focus-track"><div :style="{width:progress+'%'}"></div></div>
  <button v-if="concise" class="exit-focus" :title="'Exit focus mode'+keyHint('focus')" @click="emit('exit')"><Minimize2/></button>
  <slot name="practice"/>
  <div class="footer-wrap"><slot name="footer"/></div>
</div>
</template>
