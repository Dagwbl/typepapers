<!-- Translation of a word, selection or other sentence from the right-click menu, next to where it was clicked. -->
<script setup>
import {ref,watch,nextTick,onMounted} from 'vue'
import TranslationText from './TranslationText.vue'
const props=defineProps({note:Object,language:String})
const emit=defineEmits(['allow','retry'])
const box=ref()
function place(){
  const el=box.value
  if(!el)return
  const {width,height}=el.getBoundingClientRect(),edge=8,{x,y}=props.note
  el.style.left=Math.max(edge,Math.min(x-24,innerWidth-width-edge))+'px'
  el.style.top=Math.max(edge,y+16+height>innerHeight-edge?y-height-16:y+16)+'px'
}
onMounted(place)
watch(()=>[props.note.x,props.note.y,props.note.state,props.note.text],()=>nextTick(place))
</script>
<template>
<Teleport to="body">
  <div ref="box" class="translation-note" role="dialog" aria-label="Translation">
    <TranslationText :state="note.state" :text="note.text" :language="language" @allow="emit('allow')" @retry="emit('retry')"/>
  </div>
</Teleport>
</template>
