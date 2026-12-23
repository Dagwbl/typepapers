<!-- A short talk of your own: write it, choose cue words, then give it three times, each time shorter (the 4/3/2 technique
     of Maurice and Nation). While you speak you see only the cue words. -->
<script setup>
import {ref,computed,watch,nextTick,onBeforeUnmount} from 'vue'
import {Mic,Plus,Trash2,Check} from 'lucide-vue-next'
import EarSetup from './EarSetup.vue'
import SegmentedControl from './SegmentedControl.vue'
import {ear,earSetup,system,listensItself,startEar,stopEar,finishEar,forgetEar,dictation,startDictation} from './ear.js'
import {speakPrompt} from './speak-prompt.mjs'
import {wordsOf} from './patterns.mjs'
import {plain} from './academic.mjs'
import {dayKey} from './study.mjs'
import {newTalk,points,heardCues,pointState,wordCount,LENGTHS,lengthFor,roundResult,time} from './talks.mjs'
const props=defineProps({bridge:Object,talks:Array,mine:Array,options:Object,once:Boolean})
const emit=defineEmits(['stop','changed','done'])
const store=computed(()=>props.bridge.library.journal)
const talk=ref(null),step=ref(1),failure=ref(''),main=ref()
const steps=[[1,'Script'],[2,'Cue words'],[3,'Talk']]
const split=text=>window.splitPaper(plain(text))
const list=computed(()=>talk.value?points(talk.value.script,talk.value.cues,split):[])
const words=computed(()=>wordCount(talk.value?.script||''))
const ready=computed(()=>list.value.length>0)
const nameOf=t=>t.title.trim()||t.script.trim().split(/\s+/).slice(0,8).join(' ')||'Untitled talk'

let timer,dirty=false
function flush(){
  clearTimeout(timer)
  if(!dirty||!talk.value)return
  if(!talk.value.script.trim()&&!talk.value.title.trim())return
  dirty=false
  // Cues of sentences that are no longer in the script are dropped.
  const kept=Object.fromEntries(list.value.filter(p=>talk.value.cues[p.text]).map(p=>[p.text,p.keep]))
  if(!store.value.put('entries',talk.value.id,{...talk.value,cues:kept,updated:Date.now()})){dirty=true;failure.value='Could not save your talk.'}
  else emit('changed')
}
function changed(){dirty=true;clearTimeout(timer);timer=setTimeout(flush,400)}
defineExpose({flush})
function choose(t){
  talk.value=JSON.parse(JSON.stringify(t));length.value=lengthFor(t.script)
  reset();round.value=0;step.value=t.script.trim()?3:1
}
function back(){flush();leave();talk.value=null}
function remove(){
  if(!window.confirm('Remove this talk and its results?'))return
  clearTimeout(timer);dirty=false;leave()
  store.value.put('entries',talk.value.id,null);talk.value=null;emit('changed')
}
function open(n){if(n>1&&!ready.value)return;flush();leave();step.value=n;nextTick(()=>main.value?.focus())}

// 1. Script. Sentences written in the pattern practice are the natural material.
const unused=computed(()=>props.mine.filter(t=>!talk.value.script.includes(t)).slice(0,8))
function add(text){talk.value.script=(talk.value.script.trimEnd()+'\n'+text).trimStart();changed()}

// 2. Cue words
function flip(p,i){
  const keep=p.keep.includes(i)?p.keep.filter(k=>k!==i):[...p.keep,i].sort((a,b)=>a-b)
  talk.value.cues={...talk.value.cues,[p.text]:keep};changed()
}

// 3. Talk
const length=ref(LENGTHS[0]),round=ref(0),stage=ref('ready')  // ready, waiting, talking, finishing, done
const said=ref(''),pauses=ref([]),seconds=ref(0),result=ref(null),field=ref()
const limit=computed(()=>length.value[Math.min(round.value,2)])
// The recognizer changes its mind while you speak, so a cue is marked once two versions in a row have it.
const before=ref('')
const cues=computed(()=>{
  const now=heardCues(list.value,said.value)
  if(stage.value!=='talking')return now
  const earlier=heardCues(list.value,before.value)
  return now.map((p,n)=>p.map((yes,k)=>yes&&earlier[n][k]))
})
const states=computed(()=>cues.value.map(pointState))
const left=computed(()=>limit.value-seconds.value)
// The pace rests between updates, so nothing flickers while you speak.
const pace=ref(null)
const own=computed(()=>listensItself(props.options)),listening=computed(()=>dictation.state==='on')
const prompt=computed(()=>speakPrompt({system,own:own.value,ear,dictation,act:'give your talk'}))
let began=0,clock
function reset(){said.value=before.value='';pace.value=null;pauses.value=[];seconds.value=0;result.value=null;stage.value='ready'}
function leave(){clearInterval(clock);stopEar();if(stage.value!=='done')reset()}
async function start(){
  reset();stage.value='waiting';emit('stop')
  await nextTick();main.value?.focus()
  if(own.value)return startEar({text:t=>{before.value=said.value;said.value=t},pauses:p=>{pauses.value=[...p]},expect:list.value.map(p=>plain(p.text))})
  field.value?.focus()
  await startDictation(props.bridge)
  run()
}
// The clock starts when the microphone is open, not while it is being prepared.
watch(()=>ear.state,s=>{
  if(stage.value==='waiting'&&s==='on')run()
  // Unplugged, or silent for minutes: keep what was said.
  else if(stage.value==='talking'&&own.value&&['off','failed'].includes(s))finish()
})
function run(){
  if(stage.value!=='waiting')return
  stage.value='talking';began=performance.now()
  // The download question took the focus with it when it closed.
  nextTick(()=>(field.value||main.value)?.focus())
  clearInterval(clock)
  let next=10
  clock=setInterval(()=>{
    seconds.value=(performance.now()-began)/1000
    if(seconds.value>=next){next+=5;pace.value=Math.round(wordCount(said.value)*60/seconds.value)}
  },250)
}
async function finish(){
  if(stage.value!=='talking')return
  clearInterval(clock)
  seconds.value=(performance.now()-began)/1000
  stage.value='finishing'
  const id=talk.value.id
  if(own.value)await finishEar()
  else stopEar()
  if(stage.value!=='finishing'||talk.value?.id!==id)return
  result.value=roundResult({list:list.value,said:said.value,seconds:seconds.value,limit:limit.value,pauses:own.value?pauses.value:null})
  stage.value='done'
  if(result.value.words){
    talk.value.rounds=[...talk.value.rounds,{...result.value,round:round.value+1}].slice(-60);dirty=true;flush()
    props.bridge.study.count(dayKey(),{cards:1,talks:1})
  }
  nextTick(()=>main.value?.focus())
}
function cancel(){clearInterval(clock);stopEar();reset()}
async function useSystemDictation(){props.options.listenWith='system';await nextTick();start()}
// After the third round, a talk started from Today goes back there.
const complete=computed(()=>props.once&&round.value>=2&&!!result.value?.words)
function again(next){
  if(next&&complete.value)return emit('done')
  if(next)round.value=round.value>=2?0:round.value+1;start()}
const past=computed(()=>[...(talk.value?.rounds||[])].reverse().slice(0,6))
const day=at=>new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'})
watch(length,()=>{round.value=0})
function key(e){
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.key!=='Enter'||e.target.closest('button,textarea:not(.talk-said),input'))return
  if(step.value!==3)return
  e.preventDefault()
  if(stage.value==='talking')finish()
  else if(stage.value==='ready')start()
  else if(stage.value==='done')again(true)
}
onBeforeUnmount(()=>{flush();leave()})
</script>
<template>
<section v-if="!talk" class="loop">
  <div class="line9"><h2>Practice a talk</h2><button id="talk-new" class="primary" @click="choose(newTalk())"><Plus/>New talk</button></div>
  <p class="loop-hint">Give a short talk from cue words, three times, each time shorter. Good for a group meeting or a conference.</p>
  <button v-for="t in talks" :key="t.id" class="paper-item talk-item" @click="choose(t)"><span>{{nameOf(t)}}</span><small>{{t.rounds.length?t.rounds.length+(t.rounds.length===1?' round':' rounds')+' · last '+day(t.rounds.at(-1).at):'Not given yet'}}</small></button>
</section>
<section v-else ref="main" class="loop" tabindex="-1" @keydown="key">
  <div class="line9 loop-from"><small>{{nameOf(talk)}}</small><button @click="back">All talks</button></div>
  <ol class="loop-steps">
    <li v-for="[n,name] in steps" :key="n"><button :aria-current="step===n?'step':null" :class="{selected:step===n}" :disabled="n>1&&!ready" @click="open(n)"><i>{{n}}</i>{{name}}</button></li>
  </ol>
  <p v-if="failure" class="error" role="alert">{{failure}}</p>

  <template v-if="step===1">
    <label>Title<input id="talk-title" v-model="talk.title" placeholder="Group meeting, Monday" @input="changed"></label>
    <label>What you want to say, in short sentences<textarea id="talk-script" rows="9" v-model="talk.script" placeholder="Deep mines are hot, and cooling them uses a lot of energy." @input="changed"></textarea></label>
    <p class="loop-hint">{{ready?list.length+(list.length===1?' point':' points')+' · '+words+' words':'Each sentence becomes one point of your talk.'}}</p>
    <div v-if="unused.length" class="talk-mine"><small>Add a sentence you wrote with a pattern</small><button v-for="t in unused" :key="t" @click="add(t)"><Plus/>{{t}}</button></div>
    <div class="loop-actions"><button @click="remove"><Trash2/>Remove talk</button><button id="talk-cues" class="primary" :disabled="!ready" @click="open(2)">Choose cue words</button></div>
  </template>

  <template v-else-if="step===2">
    <h2>What will remind you?</h2>
    <p class="loop-hint">While you speak, you see only the bold words. Two or three for each point are enough. Click a word to change it.</p>
    <ol class="talk-points">
      <li v-for="(p,n) in list" :key="n" class="loop-text"><template v-for="(w,i) in wordsOf(p.text)" :key="i"><button :class="{stays:p.keep.includes(i)}" :aria-pressed="p.keep.includes(i)" @click="flip(p,i)">{{w.word}}</button>{{w.nextSpace?' ':''}}</template></li>
    </ol>
    <div class="loop-actions"><button id="talk-go" class="primary" @click="open(3)">Go to the talk</button></div>
  </template>

  <template v-else>
    <div class="talk-head">
      <h2>Round {{round+1}} of 3</h2>
      <span v-if="stage==='ready'" class="talk-length"><SegmentedControl label="Length of the rounds" :choices="LENGTHS.map(l=>[l,l.map(s=>s/60).join(' · ')+' min'])" v-model="length"/></span>
      <span v-else-if="stage!=='done'" class="talk-clock" role="timer" :class="{over:left<0}">{{time(left)}}</span>
    </div>
    <p class="loop-hint">{{
      stage==='ready'?'Give the whole talk in '+limit/60+(limit===60?' minute':' minutes')+'. Use your own words, not the script.'
      :stage==='waiting'?'The clock starts when the microphone is on.'
      :stage==='finishing'?'Writing down your last words…'
      :stage==='done'?(!result.words?'Nothing was heard. Check the microphone and try again.':round<2?'Next, say the same things in less time. Drop the small words, not the points.':'Three rounds done. Try it once more tomorrow.')
      :(pace?pace+' words a minute':'Keep going, small mistakes do not matter.')}}</p>
    <EarSetup v-if="stage==='waiting'&&earSetup" :bridge="bridge" @system="useSystemDictation"/>
    <p v-else-if="stage==='waiting'&&ear.state==='failed'" class="error">{{ear.error}}</p>

    <div v-if="stage==='done'&&result.words" class="talk-tiles">
      <div><b>{{time(result.seconds)}}</b><small>of {{time(limit)}}</small></div>
      <div><b>{{result.pace??'–'}}</b><small>words a minute</small></div>
      <div><b>{{result.pauses??'–'}}</b><small>{{result.pauses==null?'pauses not measured':result.longest?'long pauses, longest '+Math.round(result.longest)+' s':'pauses over 2 s'}}</small></div>
      <div><b>{{result.said}} / {{result.total}}</b><small>points mentioned</small></div>
    </div>

    <ol class="talk-cues" :class="{done:stage==='done'}">
      <li v-for="(p,n) in list" :key="n" :class="stage==='ready'?'':states[n]"><span class="cue-list"><b v-for="(c,k) in p.cues" :key="k" :class="{heard:stage!=='ready'&&cues[n][k]}">{{c}}</b><b v-if="!p.cues.length">{{p.text}}</b></span><Check v-if="stage!=='ready'&&p.cues.length&&states[n]!=='missed'" class="cue-ok"/>
        <p v-if="stage==='done'&&result.words&&states[n]==='missed'">{{p.text}}</p></li>
    </ol>
    <p v-if="stage==='done'&&result.words&&result.said<result.total" class="loop-hint">Points without a check show the sentence from your script. You may have said them in other words.</p>

    <textarea v-if="!own&&['waiting','talking'].includes(stage)" ref="field" class="talk-said" rows="2" v-model="said" :placeholder="prompt" aria-label="What was heard" autocomplete="off" spellcheck="false" @input="forgetEar"></textarea>
    <details v-if="stage==='done'&&result.words" class="talk-heard"><summary>What was heard</summary><p>{{said}}</p></details>

    <div class="loop-actions">
      <button v-if="stage==='ready'" id="talk-start" class="primary" @click="start"><Mic/>Start talking<small>Enter</small></button>
      <template v-else-if="stage==='done'"><button @click="again(false)">Repeat this round</button><button id="talk-next" class="primary" @click="again(true)"><Mic v-if="!complete"/>{{complete?'Done':round<2?'Round '+(round+2)+' in '+length[round+1]/60+' min':'Start again'}}<small>Enter</small></button></template>
      <template v-else><span class="talk-live mic" :class="{live:ear.state==='on'||listening}" :style="{'--level':ear.level.toFixed(2)}"><Mic/>{{stage==='talking'?'Listening':stage==='finishing'?'Almost done':'Starting'}}</span><button @click="cancel">Cancel</button><button v-if="stage==='waiting'&&ear.state==='failed'&&!ear.blocked" @click="start">Try again</button><button id="talk-finish" class="primary" :disabled="stage!=='talking'" @click="finish">Finish<small>Enter</small></button></template>
    </div>

    <table v-if="past.length&&['ready','done'].includes(stage)" class="talk-past">
      <thead><tr><th>Earlier rounds</th><th>Time</th><th>Words / min</th><th>Long pauses</th><th>Points</th></tr></thead>
      <tbody><tr v-for="r in past" :key="r.at"><td>{{day(r.at)}}, {{r.limit/60}} min</td><td>{{time(r.seconds)}}</td><td>{{r.pace??'–'}}</td><td>{{r.pauses??'–'}}</td><td>{{r.said}} / {{r.total}}</td></tr></tbody>
    </table>
  </template>
</section>
</template>
