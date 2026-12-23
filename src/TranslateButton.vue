<!-- The translation switch, with a small menu for what to translate and into which language. -->
<script setup>
import {ref,nextTick,onMounted,onUnmounted} from 'vue'
import {Languages,ChevronUp,Check} from 'lucide-vue-next'
import {languages} from './translator.mjs'
defineProps({on:Boolean,options:Object})
const emit=defineEmits(['toggle','choose','close'])
const root=ref(),opened=ref(false)
function show(){opened.value=true;nextTick(()=>root.value.querySelector('[aria-checked=true]')?.focus())}
function close(refocus){
  if(!opened.value)return
  opened.value=false
  if(refocus)emit('close')
}
function choose(all){close(true);emit('choose',all)}
function key(e){
  if(!opened.value)return
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();return close(true)}
  const items=[...root.value.querySelectorAll('[role=menuitemradio]')],at=items.indexOf(document.activeElement)
  if(at>=0&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();items[1-at].focus()}
}
function outside(e){if(!root.value?.contains(e.target))close(false)}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
<div ref="root" class="translate" :class="{selected:on}" @keydown="key">
  <button id="translate" :aria-pressed="on" :title="(on?'Hide translations':options.translateAll?'Translate all sentences':'Translate this sentence')+' (Alt + T)'" @click="emit('toggle')"><Languages/></button>
  <button id="translate-options" title="Translation options" aria-haspopup="menu" :aria-expanded="opened" @click="opened?close(true):show()"><ChevronUp/></button>
  <div v-if="opened" class="translate-menu" role="menu" aria-label="Translation" @mousedown.stop>
    <button v-for="[all,name] in [[false,'Current sentence'],[true,'All sentences']]" :key="name" role="menuitemradio" :aria-checked="!!options.translateAll===all" @click="choose(all)"><Check/>{{name}}</button>
    <hr>
    <label>Into<select aria-label="Translate into" v-model="options.language" @change="close(true)"><option v-for="(name,id) in languages" :key="id" :value="id">{{name}}</option></select></label>
  </div>
</div>
</template>
