<!-- The translation switch. Its card says what to translate and into which language. -->
<script setup>
import {useShortcuts} from './useShortcuts.js'
const {keyLabel,keyHint}=useShortcuts()
import {computed} from 'vue'
import {Languages} from 'lucide-vue-next'
import SegmentedControl from './SegmentedControl.vue'
import ToolCard from './ToolCard.vue'
import {languages} from './translator.mjs'
const props=defineProps({on:Boolean,options:Object})
const emit=defineEmits(['toggle','choose','close'])
// While translation is off neither choice is marked, and choosing one switches it on.
const mode=computed({get:()=>props.on?!!props.options.translateAll:null,set:all=>emit('choose',all)})
</script>
<template>
<ToolCard id="translate" class="translate" :on="on" name="Translation" :shortcut="keyLabel('translate')" :title="(on?'Hide':'Show')+' translations'+keyHint('translate')" @toggle="emit('toggle')" @close="emit('close')">
  <template #icon><Languages/></template>
  <template #default="{chosen}">
    <SegmentedControl label="What to translate" v-model="mode" :choices="[[false,'Current'],[true,'All']]" @change="chosen"/>
    <label>Into<select aria-label="Translate into" v-model="options.language" @change="chosen"><option v-for="(name,id) in languages" :key="id" :value="id">{{name}}</option></select></label>
  </template>
</ToolCard>
</template>
