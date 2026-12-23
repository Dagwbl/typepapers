<!-- The switch that hides the sentence. Its card says how much of it, from the easiest way to the hardest. -->
<script setup>
import {Eye,EyeOff} from 'lucide-vue-next'
import ToolCard from './ToolCard.vue'
import {AHEAD} from './hiding.mjs'
defineProps({way:String})
const emit=defineEmits(['toggle','choose','close'])
const WAYS=[
  ['ahead',`Next ${AHEAD} characters`,'Read ahead and hold them in mind'],
  ['sentence','The sentence','Read it, then type it from memory'],
  ['dictation','All text (dictation)','Listen, then type what you heard']
]
</script>
<template>
<ToolCard id="dictation" class="hide-text" :on="!!way" always name="Hide the text" shortcut="Alt + D" :title="(way?'Show':'Hide')+' the text (Alt + D)'" @toggle="emit('toggle')" @close="emit('close')">
  <template #icon><EyeOff v-if="way"/><Eye v-else/></template>
  <template #default="{chosen}">
    <div role="radiogroup" aria-label="What to hide">
      <label v-for="[id,name,about] in WAYS" :key="id"><input type="radio" name="hide-text" :value="id" :checked="way===id" @change="emit('choose',id);chosen()"><span><b>{{name}}</b><small>{{about}}</small></span></label>
    </div>
  </template>
</ToolCard>
</template>
