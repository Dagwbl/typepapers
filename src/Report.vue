<!-- TypeWords TypingArticle end options and currentPractice learning record, GPL-3.0 -->
<script setup>
import {useShortcuts} from './useShortcuts.js'
const {keyLabel,keyHint}=useShortcuts()
import {ref,computed} from 'vue'
import {X,EarOff,SpellCheck,RotateCcw,Flame,CalendarCheck,Target} from 'lucide-vue-next'
import {dayKey,week,progress} from './study.mjs'
import DayChart from './DayChart.vue'
import {streak} from './learning.mjs'
const props=defineProps({passage:String,nextSection:String,stats:Object,library:Object,scope:String,run:Object,dictation:Boolean,sentences:Array,title:String,bridge:Object})
const emit=defineEmits(['dictate','section','focus','pause','restart','resume','vocab','next','go','review'])
const panel=ref(),heading=ref(),history=ref([])
// Today's progress and the last week, across all papers (formerly the Today page of the workspace).
const today=ref(null),goals=ref({}),recent=ref(null),chain=ref(0),useful=ref(null),editing=ref(false),picked=ref(null),allHistory=ref(false)
const journal=computed(()=>props.library?.journal)
const goalTiles=computed(()=>today.value&&[['Own sentences',today.value.imitation||0,'imitation'],['Exercises',today.value.cards||0,'cards'],['Minutes typing',Math.floor((today.value.ms||0)/60000),'minutes']])
function readToday(){
  const read=props.bridge?.study?.read
  if(!read){today.value=null;return}
  const day=k=>read('day.'+k)||{}
  today.value=day(dayKey())
  recent.value=week(day)
  chain.value=streak(day)
  goals.value=journal.value?.read('goals')||{}
  useful.value=progress(day,journal.value?.read('entries')||{})
}
function setGoal(key,value){
  journal.value.put('goals',key,Math.max(1,Math.min(180,Math.round(+value)||1)))
  readToday()
}
const many=(n,word)=>n+' '+word+(n===1?'':'s')
const dayText=(d,i)=>{
  const [y,m,day]=d.date.split('-').map(Number)
  const name=i===6?'Today':new Date(y,m-1,day).toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'})
  return d.sentences?[name,many(d.sentences,'sentence'),Math.round(d.ms/60000)+' min',d.speed&&d.speed+' WPM',d.accuracy&&d.accuracy+'%'].filter(Boolean).join(' · '):name+' · no typing'
}
const chart=key=>recent.value.days.map((d,i)=>{
  const [y,m,day]=d.date.split('-').map(Number)
  return {date:d.date,value:d[key],text:dayText(d,i),name:i===6?'Today':new Date(y,m-1,day).toLocaleDateString('en',{weekday:'short'})}
})
const weekText=computed(()=>{
  const i=recent.value.days.findIndex(d=>d.date===picked.value)
  return i<0?many(recent.value.sentences,'sentence')+' · '+Math.round(recent.value.ms/60000)+' min in total':dayText(recent.value.days[i],i)
})
const ranked=data=>Object.entries(data).sort((a,b)=>b[1]-a[1]).slice(0,5)
// What you can do without looking. Typing speed says nothing about English, so it comes further down.
const leading=computed(()=>{
  const {now,before,saved}=useful.value
  const notes=(...list)=>list.filter(Boolean).join(' · ')
  return [
    ['Patterns used',now.patterns,'',now.patterns?notes(many(now.sentences,'new sentence'),before.patterns&&'week before '+many(before.patterns,'pattern')):
      saved?many(saved,'pattern')+' saved. Write a sentence with one.':keyLabel('pattern')?'Press '+keyLabel('pattern')+' on a good sentence.':'Choose a sentence to practice its pattern.'],
    ['Words remembered',now.recallTried?now.recalled:'–',now.recallTried?'/ '+now.recallTried:'',now.recallTried?notes('in word reviews',before.recallTried&&'week before '+before.recalled+' / '+before.recallTried):'Review your words'+keyHint('review')+'.'],
    ['Caught on first hearing',now.caught==null?'–':now.caught+'%','',now.heardTried?notes(now.heard+' of '+many(now.heardTried,'word'),before.caught!=null&&'week before '+before.caught+'%'):'Type by ear'+keyHint('hide')+'.']
  ]
})
const minutes=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
const previous=computed(()=>history.value.find(r=>r.passage===props.passage&&!!r.dictation===props.dictation&&r.id!==props.run.id&&r.complete))
// Each number is set against the last attempt at this passage, or else against the days before today.
const against=key=>{
  const unit=key==='accuracy'?'%':''
  if(previous.value)return 'last time '+previous.value[key]+unit
  const usual=recent.value?.usual[key]
  return usual?'usually '+usual+unit:''
}
const tiles=computed(()=>{
  const s=props.stats,left=s.total-s.completed
  return [
    [s.completed,'/ '+s.total,'Sentences',[left&&left+' left',s.skipped&&s.skipped+' skipped'].filter(Boolean).join(', ')||'all typed'],
    [minutes(s.ms),'','Active time',previous.value?'last time '+minutes(previous.value.ms):''],
    [s.speed||'–','','Words per minute',s.speed?against('speed'):''],
    [s.attempts?s.accuracy+'%':'–','','Accuracy',s.attempts?[s.attempts-s.hits+' wrong',against('accuracy')].filter(Boolean).join(' · '):'']
  ]
})
const when=date=>new Date(date).toLocaleString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function open(){
  emit('pause')
  editing.value=allHistory.value=false
  picked.value=null
  history.value=props.library?.history()||[]
  try{readToday()}catch{today.value=null}
  panel.value.showModal()
  heading.value.focus()
  panel.value.scrollTop=0
}
function act(name,value){panel.value.close();emit(name,value)}
defineExpose({open})
</script>
<template>
<dialog class="study-dialog report" ref="panel" aria-labelledby="report-title" @close="emit('focus')">
  <!-- The title takes the focus on opening, so keys still being typed do not press a button. -->
  <div class="report-head">
    <div><h2 id="report-title" ref="heading" tabindex="-1">{{stats.complete?'Practice complete':'Practice report'}}</h2><p>{{title}} · {{scope}} · {{stats.completed}} / {{many(stats.total,'sentence')}}</p></div>
    <button title="Close report (Esc)" @click="panel.close()"><X/></button>
  </div>
  <section v-if="today" class="report-lead">
    <div class="report-title"><h3>Last 7 days</h3><small>all papers</small></div>
    <div class="report-tiles">
      <div v-for="[label,value,unit,note] in leading" :key="label"><small>{{label}}</small><b>{{value}} <span v-if="unit">{{unit}}</span></b><small>{{note}}</small></div>
    </div>
  </section>
  <div class="report-actions">
    <div>
      <button v-if="!stats.complete" class="primary" @click="act('resume')">Go to first unfinished</button>
      <button v-if="stats.complete" :class="library?'secondary':'primary'" title="Hide the text and type this passage again from listening" @click="act('dictate')"><EarOff/>Dictate this passage</button>
      <button v-if="nextSection" class="secondary" @click="act('section')">Next section</button>
      <button v-if="library" :class="stats.complete?'primary':'secondary'" @click="act('next')">Next paper</button>
    </div>
    <button class="reset" :title="stats.complete?'Practice this passage again from the start':'Discard this attempt and start over'" @click="act('restart')"><RotateCcw/>{{stats.complete?'Practice again':'Start new attempt'}}</button>
  </div>
  <template v-if="today">
    <section v-if="journal">
      <div class="report-title"><h3>Today</h3><small v-if="chain"><Flame/>{{many(chain,'day')}} in a row</small>
        <button :aria-pressed="editing" @click="editing=!editing"><Target/>{{editing?'Done':'Change goals'}}</button>
        <button :title="'Due reviews, notebook and saved sessions'+keyHint('review')" @click="act('review')"><CalendarCheck/>Review and notebook</button></div>
      <div class="report-goals">
        <div v-for="[label,n,key] in goalTiles" :key="key">
          <div><span>{{label}}</span><label v-if="editing">Goal <input type="number" min="1" max="180" :aria-label="'Daily goal: '+label" :value="goals[key]" @change="setGoal(key,$event.target.value)"></label><span v-else><b>{{n}}</b> / {{goals[key]}}</span></div>
          <div class="goal-bar" role="progressbar" :aria-label="label" :aria-valuenow="n" :aria-valuemax="goals[key]"><div :style="{width:Math.min(100,100*n/goals[key])+'%'}"></div></div>
        </div>
      </div>
    </section>
  </template>
  <section v-if="Object.keys(run.errors).length">
    <div class="report-title"><h3>Words you missed</h3><button @click="act('vocab')"><SpellCheck/>Vocabulary</button></div>
    <div class="report-words"><span v-for="[word,n] in ranked(run.errors)" :key="word">{{word}}<small v-if="n>1">× {{n}}</small></span></div>
  </section>
  <section v-if="Object.keys(run.difficult).length">
    <div class="report-title"><h3>Sentences to revisit</h3></div>
    <button v-for="[i,n] in ranked(run.difficult)" :key="i" class="report-sentence" title="Go to this sentence" @click="act('go',Number(i))"><small>{{Number(i)+1}}</small><span>{{sentences[i]}}</span><small>{{n===1?'1 miss':n+' misses'}}</small></button>
  </section>
  <section>
    <div class="report-title"><h3>Typing</h3><small>this attempt</small></div>
    <div class="report-tiles typing">
      <div v-for="[value,unit,label,note] in tiles" :key="label"><small>{{label}}</small><b>{{value}} <span v-if="unit">{{unit}}</span></b><small>{{note}}</small></div>
    </div>
    <template v-if="recent?.sentences">
      <div class="report-title report-week"><small>Last 7 days, all papers: {{weekText}}</small></div>
      <div class="report-charts">
        <DayChart title="Sentences typed" :days="chart('sentences')" :active="picked" @pick="picked=$event"/>
        <DayChart title="Words per minute" line :days="chart('speed')" :active="picked" @pick="picked=$event"/>
      </div>
    </template>
  </section>
  <section>
    <div class="report-title"><h3>Finished attempts</h3><button v-if="history.length>5" @click="allHistory=!allHistory">{{allHistory?'Show fewer':'Show all '+history.length}}</button></div>
    <p v-if="!history.length">When you finish a section or the whole paper, the result is kept here.</p>
    <table v-else>
      <thead><tr><th>Passage</th><th>Date</th><th>Sentences</th><th>WPM</th><th>Accuracy</th><th>Time</th></tr></thead>
      <tbody><tr v-for="r in allHistory?history:history.slice(0,5)" :key="r.id"><td>{{r.scope}}<small v-if="r.dictation"> dictation</small></td><td>{{when(r.date)}}</td><td>{{r.completed}}</td><td>{{r.speed}}</td><td>{{r.accuracy}}%</td><td>{{minutes(r.ms)}}</td></tr></tbody>
    </table>
  </section>
</dialog>
</template>
