<!-- The day's task: one sentence for your own paper, then what you wrote today and this week. Everything else waits behind "Do more". -->
<script setup>
import {ref,computed} from 'vue'
import {Check,ChevronDown,Copy} from 'lucide-vue-next'
// main: the task. more: everything else. made: {label, text, copy} once the task is done. week: the sentences written since Monday.
const props=defineProps({main:Object,more:Array,made:Object,week:Array,now:Number,doing:Object,loading:Boolean})
const emit=defineEmits(['start','copy','close'])
const heading=ref(),opened=ref(false)
const waits=computed(()=>props.loading&&props.main.id==='review')
const begun=computed(()=>props.main.n>0||props.doing?.id===props.main.id)
// A finished task can be done again from the list.
const list=computed(()=>[...props.more,...(props.main.done?[props.main]:[])])
const day=computed(()=>new Date(props.now).toLocaleDateString('en',{weekday:'long'}))
let shown=0
// Called whenever the page opens, so it always begins with the task alone.
function focus(){shown=Date.now();opened.value=false;heading.value?.focus({preventScroll:true})}
defineExpose({focus})
// The title has the focus on opening, so Enter begins. A key still on its way from typing does not.
function enter(){
  if(Date.now()-shown<500||waits.value)return
  if(!props.main.done)emit('start',props.main.id)
  else emit('close')
}
</script>
<template>
<section class="today" aria-labelledby="today-title">
  <div class="today-task">
    <template v-if="!main.done">
      <small>{{day}} · {{main.minutes}} min</small>
      <h2 id="today-title" ref="heading" tabindex="-1" @keydown.enter.prevent="enter">{{main.title}}</h2>
      <p>{{main.note}}</p>
      <div class="today-go"><button id="today-start" class="primary" :disabled="waits" @click="emit('start',main.id)">{{begun?'Continue':'Start'}}<small>Enter</small></button></div>
    </template>
    <template v-else>
      <Check class="today-check" aria-hidden="true"/>
      <h2 id="today-title" ref="heading" tabindex="-1" @keydown.enter.prevent="enter">Done for today</h2>
      <p>{{made.label}}</p>
      <p v-if="made.text" class="today-made">{{made.text}}</p>
      <div class="today-go"><button v-if="made.copy&&made.text" @click="emit('copy',made.text)"><Copy/>Copy</button><button id="today-close" class="primary" @click="emit('close')">Close<small>Enter</small></button></div>
    </template>
  </div>
  <div v-if="main.done&&made.copy&&week.length>1" class="today-sentences">
    <div><b>{{week.length}} sentences this week</b><button @click="emit('copy',week.join('\n'))"><Copy/>Copy all</button></div>
    <p v-for="(text,i) in week" :key="i">{{text}}</p>
  </div>
  <button id="today-more" class="today-toggle" :aria-expanded="opened" @click="opened=!opened">Do more<ChevronDown/></button>
  <template v-if="opened">
    <ul class="today-steps">
      <li v-for="s in list" :key="s.id"><span>{{s.title}}</span><small>{{s.done?'Done':s.goal>1&&s.n?s.n+' of '+s.goal:s.minutes+' min'}}</small><button :disabled="loading&&s.id==='review'" @click="emit('start',s.id)">{{s.done?'Again':'Start'}}</button></li>
    </ul>
    <slot/>
  </template>
</section>
</template>
