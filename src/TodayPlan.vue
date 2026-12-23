<!-- The day's practice: one small task with one button, then what it left behind. The week and everything else wait behind "Do more". -->
<script setup>
import {ref,computed} from 'vue'
import {Check,ChevronDown,Copy} from 'lucide-vue-next'
import {SKILLS} from './today.mjs'
// main: the task, or null when there is none. more: what can follow. made: {label, text, copy} once the task is done.
const props=defineProps({main:Object,more:Array,made:Object,skill:String,now:Number,finished:Object,doing:Object,loading:Boolean})
const emit=defineEmits(['pick','start','copy','close'])
const heading=ref(),opened=ref(false)
const waits=computed(()=>props.loading&&props.main?.id==='review')
const begun=computed(()=>props.main.n>0||props.doing?.id===props.main.id)
// A finished task can be done again from the list.
const list=computed(()=>[...props.more,...(props.main?.done?[props.main]:[])])
const day=computed(()=>new Date(props.now).toLocaleDateString('en',{weekday:'long'}))
let shown=0
// Called whenever the page opens, so it always begins with the task alone.
function focus(){shown=Date.now();opened.value=false;heading.value?.focus({preventScroll:true})}
defineExpose({focus})
// The title has the focus on opening, so Enter begins. A key still on its way from typing does not.
function enter(){
  if(Date.now()-shown<500||waits.value)return
  if(props.main&&!props.main.done)emit('start',props.main.id)
  else emit('close')
}
</script>
<template>
<section class="today" aria-labelledby="today-title">
  <div class="today-task">
    <template v-if="main&&!main.done">
      <small>{{day}} · {{main.minutes}} min</small>
      <h2 id="today-title" ref="heading" tabindex="-1" @keydown.enter.prevent="enter">{{main.title}}</h2>
      <p>{{main.note}}</p>
      <div class="today-go"><button id="today-start" class="primary" :disabled="waits" @click="emit('start',main.id)">{{begun?'Continue':'Start'}}<small>Enter</small></button></div>
    </template>
    <template v-else>
      <Check class="today-check" aria-hidden="true"/>
      <h2 id="today-title" ref="heading" tabindex="-1" @keydown.enter.prevent="enter">{{main?'Done for today':'Nothing to do today'}}</h2>
      <p>{{main?made.label:'You practiced every skill this week.'}}</p>
      <p v-if="main&&made.text" class="today-made">{{made.text}}</p>
      <div class="today-go"><button v-if="main&&made.copy&&made.text" @click="emit('copy',made.text)"><Copy/>Copy</button><button id="today-close" class="primary" @click="emit('close')">Close<small>Enter</small></button></div>
    </template>
  </div>
  <button id="today-more" class="today-toggle" :aria-expanded="opened" @click="opened=!opened">Do more<ChevronDown/></button>
  <template v-if="opened">
    <div class="today-week" role="group" aria-label="Skill to practice">
      <button v-for="s in SKILLS" :key="s.id" :class="{selected:s.id===skill}" :aria-pressed="s.id===skill" :title="s.day+(finished.has(s.id)?', done this week':'')" @click="emit('pick',s.id)">{{s.name}}<Check v-if="finished.has(s.id)" aria-label="done this week"/></button>
    </div>
    <ul v-if="list.length" class="today-steps">
      <li v-for="s in list" :key="s.id"><span>{{s.title}}</span><small>{{s.done?'Done':s.goal>1&&s.n?s.n+' of '+s.goal:s.minutes+' min'}}</small><button :disabled="loading&&s.id==='review'" @click="emit('start',s.id)">{{s.done?'Again':'Start'}}</button></li>
    </ul>
    <slot/>
  </template>
</section>
</template>
