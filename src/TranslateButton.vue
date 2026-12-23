<!-- The translation switch. While it is on, resting on it opens its options: what to translate and into which language. -->
<script setup>
import {ref,computed,watch,nextTick,onMounted,onUnmounted} from 'vue'
import {Languages} from 'lucide-vue-next'
import SegmentedControl from './SegmentedControl.vue'
import {languages} from './translator.mjs'
const props=defineProps({on:Boolean,options:Object})
const emit=defineEmits(['toggle','choose','close'])
const REST=350,LEAVE=250  // ms: passing over the button opens nothing, and a slip off the card does not close it
const root=ref(),opened=ref(false)
let timer,over=false
const later=(act,wait)=>{clearTimeout(timer);timer=setTimeout(act,wait)}
function close(refocus){
  clearTimeout(timer)
  if(!opened.value)return
  opened.value=false
  if(refocus)emit('close')
}
// An open language list reaches past the card, so the card stays until a language is chosen.
const leave=()=>{if(!root.value?.querySelector('select:focus'))close()}
function enter(e){
  if(e.pointerType==='touch')return
  over=true
  if(!props.on)return
  if(opened.value)clearTimeout(timer)
  else later(()=>opened.value=true,REST)
}
function exit(e){
  if(e.pointerType==='touch')return
  over=false
  later(leave,LEAVE)
}
function press(){
  if(!opened.value)clearTimeout(timer)
  emit('toggle')
}
// Keyboard: arrow up on the button. Touch: a long press.
function openNow(){
  if(!props.on)return
  clearTimeout(timer)
  opened.value=true
  nextTick(()=>root.value.querySelector('input:checked,input')?.focus())
}
watch(()=>props.on,on=>{if(!on)close()})
const mode=computed({get:()=>!!props.options.translateAll,set:all=>emit('choose',all)})
function chosen(){emit('close');if(!over)later(leave,LEAVE)}
function key(e){
  if(e.key==='Escape'&&opened.value){e.preventDefault();e.stopPropagation();close(true)}
  else if(e.key==='ArrowUp'&&e.target.id==='translate'){e.preventDefault();openNow()}
  else if(e.target.matches('input,select')&&!e.altKey)e.stopPropagation()
}
function outside(e){if(!root.value?.contains(e.target))close()}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>{clearTimeout(timer);document.removeEventListener('pointerdown',outside)})
</script>
<template>
<div ref="root" class="translate" @pointerenter="enter" @pointerleave="exit" @keydown="key">
  <button id="translate" :class="{selected:on}" :aria-pressed="on" aria-haspopup="dialog" :aria-expanded="opened" :title="on?null:'Show translations (Alt + T)'" :aria-label="(on?'Hide':'Show')+' translations (Alt + T)'" @click="press" @contextmenu.prevent="openNow"><Languages/></button>
  <div v-if="opened" class="translate-card" role="dialog" aria-label="Translation options" @mousedown.stop>
    <div class="translate-head"><b>Translation</b><small>Alt + T</small></div>
    <SegmentedControl label="What to translate" v-model="mode" :choices="[[false,'This sentence'],[true,'All']]" @change="chosen"/>
    <label>Into<select aria-label="Translate into" v-model="options.language" @change="chosen"><option v-for="(name,id) in languages" :key="id" :value="id">{{name}}</option></select></label>
  </div>
</div>
</template>
