<!-- The day's practice: the week with one skill a day, and today's steps. The first open step has the only button. -->
<script setup>
import {ref,computed} from 'vue'
import {Check} from 'lucide-vue-next'
import {SKILLS,minutesFor} from './today.mjs'
const props=defineProps({steps:Array,skill:String,now:Number,finished:Object,doing:Object,loading:Boolean})
const emit=defineEmits(['pick','start'])
const heading=ref()
const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const day=computed(()=>new Date(props.now).getDay())
const current=computed(()=>SKILLS.find(s=>s.id===props.skill))
const next=computed(()=>props.steps.find(s=>!s.done))
const left=computed(()=>minutesFor(props.steps))
const summary=computed(()=>left.value?'about '+left.value+' min':props.steps.length?'Done':'')
const note=s=>s.done?'Done':s.id==='review'?s.goal+(s.goal===1?' card':' cards'):s.goal>1&&s.n?s.n+' of '+s.goal+' done':s.minutes+' min'
let shown=0
function focus(){shown=Date.now();heading.value?.focus({preventScroll:true})}
defineExpose({focus})
// The title has the focus on opening, so Enter begins. A key still on its way from typing does not.
function begin(){if(next.value&&Date.now()-shown>500&&!(props.loading&&next.value.id==='review'))emit('start',next.value.id)}
</script>
<template>
<section class="today" aria-labelledby="today-title">
  <div class="today-head"><h2 id="today-title" ref="heading" tabindex="-1" @keydown.enter.prevent="begin">{{names[day]}}{{current?': '+current.name.toLowerCase():''}}</h2><small>{{summary}}</small></div>
  <div class="today-week" role="group" aria-label="One skill a day">
    <button v-for="(s,i) in SKILLS" :key="s.id" :class="{selected:s.id===skill,now:i===day-1}" :aria-pressed="s.id===skill" :title="finished.has(s.id)?s.name+': done this week':s.name" @click="emit('pick',s.id)"><small>{{s.day}}</small><span>{{s.name}}<Check v-if="finished.has(s.id)" aria-label="done"/></span></button>
  </div>
  <ol v-if="steps.length" class="today-steps">
    <li v-for="(s,i) in steps" :key="s.id" :class="{done:s.done,next:s===next}">
      <i aria-hidden="true"><Check v-if="s.done"/><template v-else>{{i+1}}</template></i>
      <span><b>{{s.title}}</b><small>{{note(s)}}</small></span>
      <button v-if="s===next" id="today-start" class="primary" :disabled="loading&&s.id==='review'" @click="emit('start',s.id)">{{s.n&&s.id!=='review'||doing?.id===s.id?'Continue':'Start'}}<small>Enter</small></button>
      <button v-else @click="emit('start',s.id)">{{s.done?'Again':'Start'}}</button>
    </li>
  </ol>
  <p v-else class="today-free">You practiced all five skills this week, and nothing is due. Pick a day above if you want more.</p>
  <p v-if="current&&!next" class="today-after"><b>To make it stick:</b> {{current.after[0].toLowerCase()+current.after.slice(1)}}</p>
</section>
</template>
