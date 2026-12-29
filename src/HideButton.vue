<!-- The switch that hides the sentence. Its card says what to hide, and how much of it. -->
<script setup>
import {useShortcuts} from './useShortcuts.js'
const {keyLabel,keyHint}=useShortcuts()
import {computed} from 'vue'
import {Eye,EyeOff} from 'lucide-vue-next'
import ToolCard from './ToolCard.vue'
import {STEPS,REST,stepOf} from './hiding.mjs'
const props=defineProps({way:String,ahead:Number})
const emit=defineEmits(['toggle','choose','ahead','close'])
const amount=computed(()=>props.ahead===REST?'Rest of the sentence hidden':props.ahead===1?'1 word hidden':`${props.ahead} words hidden`)
function slide(e){
  emit('ahead',STEPS[e.target.value])
  useMemory()
}
function useMemory(){if(props.way!=='memory')emit('choose','memory')}
</script>
<template>
<ToolCard id="dictation" class="hide-text" :on="!!way" name="Hide the text" :shortcut="keyLabel('hide')" :title="(way?'Show':'Hide')+' the text'+keyHint('hide')" @toggle="emit('toggle')" @close="emit('close')">
  <template #icon><EyeOff v-if="way"/><Eye v-else/></template>
  <template #default="{chosen}">
    <div role="radiogroup" aria-label="What to hide">
      <label><input type="radio" name="hide-text" value="memory" :checked="way==='memory'" @change="emit('choose','memory');chosen()"><span><b>Type from memory</b><small>Hides the words just ahead</small></span></label>
      <div class="hide-amount">
        <input type="range" min="0" :max="STEPS.length-1" :value="stepOf(ahead)" aria-label="How much to hide" :aria-valuetext="amount" @input="slide" @pointerup="useMemory();chosen()">
        <output>{{amount}}</output>
      </div>
      <label><input type="radio" name="hide-text" value="dictation" :checked="way==='dictation'" @change="emit('choose','dictation');chosen()"><span><b>Dictation</b><small>See nothing, type what you hear</small></span></label>
    </div>
  </template>
</ToolCard>
</template>
