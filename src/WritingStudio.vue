<script setup>
import {watch,computed,ref,nextTick,onUnmounted} from 'vue'
import {X,ChevronRight,BookOpenCheck,ChartNoAxesColumn,PenLine} from 'lucide-vue-next'
import {extractPattern,makeCloze,matchesAnswer,schedule,recentDays,totals,dayKey} from './study.mjs'
const props=defineProps({bridge:Object,rows:Array,index:Number})
const emit=defineEmits(['pause','focus','collect','review','library'])
const panel=ref(),input=ref(),mode=ref('Patterns'),category=ref('All'),error=ref(''),loading=ref(false)
const notes=ref([]),now=ref(Date.now()),weeks=ref([]),limit=ref(30)
const queue=ref([]),at=ref(0),guess=ref(''),checked=ref(false),correct=ref(false),hint=ref(false),scheduled=ref(false),score=ref(0)
let timer,request=0
const pages=[['Patterns',PenLine],['Review',BookOpenCheck],['Statistics',ChartNoAxesColumn]]
const patterns=computed(()=>props.rows.flatMap((row,i)=>{
  const match=extractPattern(row.text)
  return match?[{...match,row,i,context:row.text}]:[]
}))
const categories=computed(()=>['All',...new Set(patterns.value.map(p=>p.category))])
const filtered=computed(()=>patterns.value.filter(p=>category.value==='All'||p.category===category.value))
const due=computed(()=>notes.value.filter(n=>!n.state.due||n.state.due<=now.value))
const total=computed(()=>totals(weeks.value))
const peak=computed(()=>Math.max(1,...weeks.value.map(d=>d.sentences+d.cloze)))
const current=computed(()=>queue.value[at.value])
watch(current,async card=>{
  if(!card?.load)return
  const context=await card.load()
  if(current.value===card&&context&&!checked.value)card.context=context
})
const blank=computed(()=>current.value?makeCloze(current.value):null)
const grades=['again','hard','good','easy']
function interval(grade){
  const days=schedule(current.value.state,grade).days
  return days?days+'d':'10m'
}
function refreshDays(){
  weeks.value=recentDays().map(date=>({date,...totals([props.bridge.study?.read('day.'+date)])}))
}
async function loadNotes(){
  const id=++request
  loading.value=true
  try{
    const items=await props.bridge.notes()
    if(id!==request)return
    notes.value=items.map(item=>({...item,state:props.bridge.study.read('card.'+item.key)}))
      .sort((a,b)=>(a.state.due||0)-(b.state.due||0))
  }catch{error.value='Could not read Type Papers notes. Close and reopen this panel to retry.'}
  finally{if(id===request)loading.value=false}
}
function selectTab(name){
  request++
  mode.value=name
  error.value=''
  queue.value=[]
  now.value=Date.now()
  if(name==='Statistics') refreshDays()
  if(name==='Review'||name==='Statistics') loadNotes()
}
function open(name='Patterns'){
  emit('pause')
  category.value='All'
  limit.value=30
  panel.value.showModal()
  clearInterval(timer)
  timer=setInterval(()=>{now.value=Date.now()},30000)
  if(name==='Cloze')practiceCurrent()
  else selectTab(name)
}
function close(){
  clearInterval(timer)
  request++
  emit('focus')
}
onUnmounted(close)
function collect(p){
  panel.value.close()
  emit('collect',p)
}
function practiceCurrent(){
  const row=props.rows[props.index]
  if(!row)return selectTab('Patterns')
  const match=extractPattern(row.text)
  start([{row,context:row.text,phrase:row.excerpt||match?.phrase||row.text,pattern:match?.pattern,category:match?.category}])
}
function start(items,review=false){
  if(review&&props.bridge.library?.journal){panel.value.close();emit('review',items);return}
  request++
  if(!items.length)return
  mode.value='Exercise'
  scheduled.value=review
  queue.value=[...items]
  score.value=at.value=0
  reset()
}
function reset(){
  checked.value=correct.value=hint.value=false
  guess.value=error.value=''
  nextTick(()=>input.value?.focus())
}
function check(reveal=false){
  if(checked.value || (!reveal&&!guess.value.trim()))return
  correct.value=!reveal && matchesAnswer(guess.value,blank.value.answer)
  checked.value=true
  if(correct.value)score.value++
  props.bridge.study?.count(dayKey(),{cloze:1,correct:Number(correct.value)})
}
function advance(grade){
  if(!checked.value)return
  if(scheduled.value){
    const {key,state}=current.value
    if(!grades.includes(grade))return
    const next=schedule(state,grade)
    const ok=current.value.rate?current.value.rate(next):props.bridge.study.rate(key,state.reviews||0,next)
    if(!ok){error.value='Already rated in another tab. Reopen Review to refresh.';return}
    props.bridge.study?.count(dayKey(),{reviews:1})
    current.value.state=next
  }
  at.value++
  reset()
}
function formatDate(time){
  return new Date(time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
}
function metric(n,d){return d?Math.round(n*100/d)+'%':'—'}
function drill(items,review=false){open();start(items,review)}
defineExpose({open,drill})
</script>
<template>
<dialog ref="panel" class="study-dialog" :class="{exercise:mode==='Exercise'}" @close="close">
  <h2>Writing practice<button title="Close writing practice" @click="panel.close()"><X/></button></h2>
  <div class="study-tabs">
    <button v-for="[name,icon] in pages" :key="name" :class="{selected:mode===name}" @click="selectTab(name)"><component :is="icon"/>{{name}}</button>
  </div>
  <p v-if="error" class="error">{{error}}</p>
  <template v-if="mode==='Patterns'">
    <div class="study-line">
      <select aria-label="Writing function" v-model="category" @change="limit=30">
        <option v-for="cat in categories" :key="cat">{{cat}}</option>
      </select>
      <button v-if="rows.length" @click="practiceCurrent">Current sentence</button>
      <button v-if="bridge.library?.journal" @click="panel.close();emit('library')">Across papers</button>
      <button id="drill" class="primary" :disabled="!filtered.length" @click="start(filtered)">Cloze · {{filtered.length}}</button>
    </div>
    <p v-if="filtered.length">Choose a pattern to practice or edit it before saving to Zotero.</p>
    <div class="study-list" :key="category">
      <div class="example" v-for="p in filtered.slice(0,limit)" :key="p.i">
        <small>{{p.category}} · Sentence {{p.i+1}}</small>
        <h3>{{p.pattern}}</h3>
        <div>{{p.context}}</div>
        <div class="study-line"><button @click="start([p])">Practice gap</button><button @click="collect(p)">Collect pattern</button></div>
      </div>
      <button v-if="filtered.length>limit" @click="limit+=30">Show more</button>
      <p v-if="!filtered.length">No matching English patterns. Use Current sentence for a vocabulary gap, or select your own phrase with Collect.</p>
    </div>
  </template>
  <template v-else-if="mode==='Review'">
    <p v-if="loading">Reading collected phrases…</p>
    <template v-else-if="!error">
      <div class="study-line">
        <h3>{{due.length}} due · {{notes.length}} collected</h3>
        <button class="primary" id="review-due" :disabled="!due.length" @click="start(due,true)">Review due</button>
      </div>
      <p v-if="!notes.length">Use Collect to save a phrase as a Type Papers note in this library. New notes are due immediately.</p>
      <template v-else>
        <p>Rate recall after each answer to schedule the next review. Extra practice leaves the schedule unchanged.</p>
        <button @click="start(notes)">Extra practice · All phrases</button>
        <details><summary>Browse collected phrases</summary>
          <div class="study-list">
            <button class="source-row" v-for="n in notes" :key="n.key" @click="start([n])">
              <span>{{n.phrase}}</span><small>{{!n.state.due?'New':n.state.due<=now?'Due':formatDate(n.state.due)}}</small>
            </button>
          </div>
        </details>
      </template>
    </template>
  </template>
  <template v-else-if="mode==='Exercise' && current">
    <div class="study-line"><small>{{scheduled?'Scheduled review':'Cloze'}} · {{at+1}} / {{queue.length}}</small><small>{{current.category}}</small></div>
    <button v-if="current.pronounce" @click="current.pronounce()">Hear word</button>
    <div class="cloze-text">{{blank.before}}<mark>{{checked?blank.answer:hint?blank.answer[0]+'…':'____'}}</mark>{{blank.after}}</div>
    <p v-if="!blank.before && !blank.after && !blank.cue">Recall the collected word from {{current.source||"this sentence"}} · {{blank.answer.length}} characters</p>
    <p v-if="blank.cue">{{blank.cue}}</p>
    <form v-if="!checked" @submit.prevent="check()">
      <input id="answer" ref="input" v-model="guess" autocomplete="off" spellcheck="false" aria-label="Missing words" placeholder="Type the missing words"/>
      <div class="study-line">
        <button type="button" @click="hint=true">Hint</button>
        <button type="button" @click="check(true)">Show answer</button>
        <button class="primary" :disabled="!guess.trim()">Check answer</button>
      </div>
      <p v-if="hint">{{blank.answer.split(' ').length}} word(s) · {{blank.answer.length}} characters</p>
    </form>
    <template v-else>
      <h3 role="status" :class="correct?'success':'error'">{{correct?'Correct':guess?'Your answer · '+guess:'Answer revealed'}}</h3>
      <p v-if="current.pattern">{{current.pattern}}</p>
      <small>{{current.source||current.row?.section}}</small>
      <template v-if="scheduled">
        <p>How well did you remember it?</p>
        <div class="grades"><button v-for="grade in grades" :key="grade" :id="grade" @click="advance(grade)">{{grade}}<small>{{interval(grade)}}</small></button></div>
      </template>
      <div v-else class="study-line">
        <button v-if="current.row" @click="collect(current)">Collect phrase</button>
        <button class="primary" @click="advance()">{{at+1===queue.length?'Finish':'Next gap'}}<ChevronRight/></button>
      </div>
    </template>
  </template>
  <template v-else-if="mode==='Exercise'">
    <h3>{{score}} of {{queue.length}} correct</h3>
    <p v-if="scheduled">Your next reviews are scheduled on this device.</p>
    <button class="primary" @click="selectTab('Statistics')">See statistics</button>
  </template>
  <template v-else>
    <div class="study-line"><h3>Last 7 days</h3><small>This library · This device</small></div>
    <div class="metrics">
      <div><b>{{total.sentences}}</b>Sentences</div>
      <div><b>{{metric(total.hits,total.attempts)}}</b>Typing accuracy</div>
      <div><b>{{Math.floor(total.ms/60000)}}m {{Math.floor(total.ms/1000)%60}}s</b>Active typing</div>
      <div><b>{{total.correct}} / {{total.cloze}}</b>Cloze correct</div>
      <div><b>{{total.reviews}}</b>Rated reviews</div>
      <div><b>{{due.length}} / {{notes.length}}</b>Due / collected now</div>
    </div>
    <p>Sentences and cloze attempts per day</p>
    <div class="week">
      <div v-for="d in weeks" :key="d.date" :title="d.date+' · '+d.sentences+' sentences, '+d.cloze+' gaps'">
        {{d.sentences+d.cloze}}<i :style="{height:(2+64*(d.sentences+d.cloze)/peak)+'px'}"></i><small>{{d.date.slice(5)}}</small>
      </div>
    </div>
    <p>Accuracy and active time include completed typing attempts. Revealed answers count as missed gaps.</p>
  </template>
</dialog>
</template>

