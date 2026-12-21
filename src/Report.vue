<!-- TypeWords TypingArticle end options and currentPractice learning record, GPL-3.0 -->
<script setup>
import {ref,computed} from 'vue'
import {X,EarOff,SpellCheck,RotateCcw,Flame,CalendarCheck} from 'lucide-vue-next'
import {dayKey,recentDays} from './study.mjs'
import {streak} from './learning.mjs'
const props=defineProps({passage:String,nextSection:String,stats:Object,library:Object,scope:String,run:Object,dictation:Boolean,sentences:Array,title:String,bridge:Object})
const emit=defineEmits(['dictate','section','focus','pause','restart','resume','vocab','next','go','review'])
const panel=ref(),history=ref([])
// Today's progress across all papers (formerly the Today page of the workspace).
const today=ref(null),goals=ref({}),days=ref([]),chain=ref(0)
const journal=computed(()=>props.library?.journal)
const count=d=>(d.sentences||0)+(d.cards||0)+(d.imitation||0)+(d.cloze||0)-(d.cardCloze||0)
const goalTiles=computed(()=>today.value&&[['Active minutes',Math.floor((today.value.ms||0)/60000),'minutes'],['Exercises',today.value.cards||0,'cards'],['Imitations',today.value.imitation||0,'imitation']])
function readToday(){
  const read=props.bridge?.study?.read
  if(!read){today.value=null;return}
  const day=k=>read('day.'+k)||{}
  today.value=day(dayKey())
  days.value=recentDays().map(k=>({date:k,n:count(day(k))}))
  chain.value=streak(day)
  goals.value=journal.value?.read('goals')||{}
}
function setGoal(key,value){
  journal.value.put('goals',key,Math.max(1,Math.min(180,Math.round(+value)||1)))
  readToday()
}
const ranked=data=>Object.entries(data).sort((a,b)=>b[1]-a[1]).slice(0,5)
const minutes=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
const previous=computed(()=>history.value.find(r=>r.passage===props.passage&&!!r.dictation===props.dictation&&r.id!==props.run.id&&r.complete))
function open(){
  emit('pause')
  history.value=props.library?.history()||[]
  try{readToday()}catch{today.value=null}
  panel.value.showModal()
}
function act(name,value){panel.value.close();emit(name,value)}
defineExpose({open})
</script>
<template>
<dialog class="study-dialog report" ref="panel" @close="emit('focus')">
  <h2>{{stats.complete?'Practice complete':'Practice report'}}<button title="Close report" @click="panel.close()"><X/></button></h2>
  <p>{{title}} · {{scope}}</p>
  <div class="metrics">
    <div><b>{{stats.completed}} / {{stats.total}}</b>Completed</div>
    <div><b>{{minutes(stats.ms)}}</b>Active time</div>
    <div><b>{{stats.speed}}</b>WPM</div>
    <div><b>{{stats.accuracy}}%</b>Accuracy</div>
  </div>
  <p>{{stats.skipped}} skipped · {{stats.total-stats.completed-stats.skipped}} unattempted or unfinished · {{stats.attempts-stats.hits}} incorrect keys</p>
  <p v-if="previous">Previous {{dictation?'dictation':'completion'}} · {{previous.speed}} WPM · {{previous.accuracy}}% · {{minutes(previous.ms)}}</p>
  <div class="report-actions">
    <div>
      <button v-if="!stats.complete" class="primary" @click="act('resume')">First unfinished</button>
      <button v-if="stats.complete" :class="library?'secondary':'primary'" title="Hide the text and type this passage again from listening" @click="act('dictate')"><EarOff/>Dictate this passage</button>
      <button v-if="nextSection" class="secondary" @click="act('section')">Next section</button>
      <button v-if="library" :class="stats.complete?'primary':'secondary'" @click="act('next')">Next paper</button>
      <button class="secondary" @click="act('vocab')"><SpellCheck/>Vocabulary</button>
    </div>
    <button class="secondary reset" :title="stats.complete?'Practice this passage again from the start':'Discard this attempt and start over'" @click="act('restart')"><RotateCcw/>{{stats.complete?'Practice again':'Start new attempt'}}</button>
  </div>
  <template v-if="today">
    <div class="line9 today-head"><h3>Today</h3><small><Flame/>{{chain}} day streak · {{today.sentences||0}} sentences typed</small></div>
    <div v-if="journal" class="tiles9">
      <div v-for="[label,n,key] in goalTiles" :key="key"><small>{{label}}</small><b>{{n}} <small>/ {{goals[key]}}</small></b><progress :max="goals[key]" :value="n"/></div>
    </div>
    <div class="days9" aria-label="This week"><div v-for="d in days" :key="d.date" :class="{selected:d.n}">{{d.date.slice(5)}}<b>{{d.n}}</b></div></div>
    <div v-if="journal" class="line9">
      <details><summary>Daily goals</summary><div class="line9"><label v-for="[label,n,key] in goalTiles" :key="key">{{label}} <input type="number" min="1" max="180" :value="goals[key]" @change="setGoal(key,$event.target.value)"></label></div></details>
      <button class="secondary" title="Due reviews, notebook and saved sessions (Alt + Y)" @click="act('review')"><CalendarCheck/>Review and notebook</button>
    </div>
  </template>
  <h3 v-if="Object.keys(run.errors).length">Frequently missed</h3>
  <div class="study-line"><small v-for="[word,n] in ranked(run.errors)" :key="word">{{word}} × {{n}}</small></div>
  <h3 v-if="Object.keys(run.difficult).length">Sentences to revisit</h3>
  <button v-for="[i,n] in ranked(run.difficult)" :key="i" class="paper-item" @click="act('go',Number(i))"><small>× {{n}}</small><span>{{sentences[i]}}</span></button>
  <h3>Practice history</h3>
  <p v-if="!history.length">Completed attempts on this PDF will appear here.</p>
  <div class="study-list"><div class="example" v-for="r in history" :key="r.id">
    <b>{{r.scope}}</b><template v-if="r.dictation"> · dictation</template> · {{new Date(r.date).toLocaleString()}} · {{r.completed}}/{{r.total}} · {{r.speed}} WPM · {{r.accuracy}}% · {{minutes(r.ms)}}
  </div></div>
</dialog>
</template>
