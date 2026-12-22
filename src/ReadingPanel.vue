<!-- How the paper looks. It sits beside the page, so every change shows on the paper itself. -->
<script setup>
import {ref,computed,watch,nextTick,onMounted,onUnmounted} from 'vue'
import {X} from 'lucide-vue-next'
import SegmentedControl from './SegmentedControl.vue'
import {PALETTES} from './palettes.mjs'
import {READING_PRESETS,readingPreset,applyPreset} from './settings.mjs'
const props=defineProps({options:Object})
const emit=defineEmits(['close','focus'])
const current=computed(()=>readingPreset(props.options))
const px=em=>Math.round(em*props.options.size)+' px'
const sliders=computed(()=>{
  const o=props.options
  return [
    ['size','Text size',12,32,1,o.size+' px'],
    ['lineSpacing','Line spacing',1.2,2.4,.1,String(o.lineSpacing)],
    ['paragraphGap','Paragraph spacing',0,3,.25,px(o.paragraphGap)],
    ...(o.sentenceFlow?[]:[['sentenceGap','Sentence spacing',0,1.5,.06,px(o.sentenceGap)]]),
    ['textWidth','Text width',560,1200,10,o.textWidth+' px']
  ]
})
// The column cannot be wider than the space between the side panels.
const tight=ref(false)
function measure(){
  const column=document.querySelector('.typing-article')
  tight.value=!!column&&column.getBoundingClientRect().width<props.options.textWidth-1
}
watch(()=>[props.options.textWidth,props.options.outline],()=>nextTick(measure))
onMounted(()=>{measure();window.addEventListener('resize',measure)})
onUnmounted(()=>window.removeEventListener('resize',measure))
</script>
<template>
<!-- After a mouse click, keys go back to the paper. Keyboard users keep their place in the panel. -->
<aside class="reading-panel" aria-label="Reading layout" @click="$event.detail&&emit('focus')">
  <header><h2>Reading layout</h2><button title="Close (Esc)" aria-label="Close reading layout" @click="emit('close')"><X/></button></header>
  <div class="presets" role="group" aria-label="Presets">
    <button v-for="p in READING_PRESETS" :key="p.id" :aria-pressed="current===p.id" @click="applyPreset(options,p.id)">
      <svg viewBox="0 0 60 44" aria-hidden="true">
        <path v-if="p.id==='compact'" d="M6 7h48M6 13h40M6 19h46M6 25h36M6 31h48M6 37h30"/>
        <path v-else-if="p.id==='comfortable'" d="M10 9h36M10 17h40M10 29h38M10 37h26"/>
        <path v-else d="M13 8h34M13 14h34M13 20h20M17 29h30M13 35h34"/>
      </svg>{{p.name}}</button>
  </div>
  <div class="reading-choice reading-theme"><span>Color theme</span>
    <div class="themes" role="group" aria-label="Color theme">
      <button v-for="p in PALETTES" :key="p.id" :aria-pressed="options.palette===p.id" @click="options.palette=p.id">
        <i aria-hidden="true" :style="{background:`light-dark(${p.light.bg},${p.dark.bg})`,'--a':`light-dark(${p.light.accent},${p.dark.accent})`,'--b':`light-dark(${p.light.typed},${p.dark.typed})`}"></i>{{p.name}}</button>
    </div>
  </div>
  <div class="reading-choice reading-mode"><span>Light or dark</span><SegmentedControl label="Light or dark" v-model="options.theme" :choices="[['system','System'],['light','Light'],['dark','Dark']]"/></div>
  <div class="reading-choice"><span>Line you are typing</span><SegmentedControl label="Line you are typing" v-model="options.typewriter" :choices="[[true,'Stays in place'],[false,'Moves down']]"/></div>
  <label v-for="[key,name,min,max,step,shown] in sliders" :key="key" class="reading-slider">
    <span>{{name}}</span><output>{{shown}}</output>
    <input type="range" :min="min" :max="max" :step="step" v-model.number="options[key]">
    <small v-if="key==='textWidth'&&tight">The text already fills this window.</small>
  </label>
  <div class="reading-choice"><span>Typeface</span><SegmentedControl label="Typeface" v-model="options.serif" :choices="[[false,'Sans serif'],[true,'Serif']]"/></div>
  <div class="reading-choice"><span>Sentences</span><SegmentedControl label="Sentences" v-model="options.sentenceFlow" :choices="[[false,'One per line'],[true,'Paragraph']]"/></div>
  <div class="reading-choice"><span>Alignment</span><SegmentedControl label="Alignment" v-model="options.align" :choices="[['left','Left'],['justify','Justified']]"/></div>
</aside>
</template>
