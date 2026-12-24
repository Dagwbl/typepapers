<!-- A toolbar switch with a card of options above it. Resting on the button opens the card, and the button itself only switches. -->
<script setup>
import {ref,nextTick,onMounted,onUnmounted} from 'vue'
const props=defineProps({id:String,on:Boolean,title:String,name:String,shortcut:String})
const emit=defineEmits(['toggle','close'])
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
  clearTimeout(timer)
  opened.value=true
  nextTick(()=>root.value.querySelector('input:checked,input')?.focus())
}
function chosen(){emit('close');if(!over)later(leave,LEAVE)}
function key(e){
  if(e.key==='Escape'&&opened.value){e.preventDefault();e.stopPropagation();close(true)}
  else if(e.key==='ArrowUp'&&e.target.id===props.id){e.preventDefault();openNow()}
  else if(e.target.matches('input,select')&&!e.altKey)e.stopPropagation()
}
function outside(e){if(!root.value?.contains(e.target))close()}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>{clearTimeout(timer);document.removeEventListener('pointerdown',outside)})
</script>
<template>
<div ref="root" class="tool-card" @pointerenter="enter" @pointerleave="exit" @keydown="key">
  <button :id="id" :class="{selected:on}" :aria-pressed="on" aria-haspopup="dialog" :aria-expanded="opened" :aria-label="title" @click="press" @contextmenu.prevent="openNow"><slot name="icon"/></button>
  <div v-if="opened" class="card" role="dialog" :aria-label="name" @mousedown.stop>
    <div class="card-head"><b>{{name}}</b><small>{{shortcut}}</small></div>
    <slot :chosen="chosen"/>
  </div>
</div>
</template>
