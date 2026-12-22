<!-- TypeWords usePracticeSentenceSession with local speech, ECDICT and review schedules. -->
<script setup>
import {ref,computed,nextTick,watch,onBeforeUnmount} from 'vue'
import {usePracticeSentenceSession} from './usePracticeSentenceSession'
import {makeCloze,matchesAnswer,schedule,dayKey} from './study.mjs'
import {resolveWordLookup} from './dictionary.mjs'
import {modes} from './learning.mjs'
import {heardWord} from './speaking.mjs'
import {Mic} from 'lucide-vue-next'
const props=defineProps({bridge:Object,example:Function})
const emit=defineEmits(['finish','speak','stop','refresh'])
const {session,currentItem:card,isComplete,init,applyCache,markWrong,completeCurrent,snapshot}=usePracticeSentenceSession()
const guess=ref(''),checked=ref(false),correct=ref(false),data=ref(null),context=ref(''),field=ref(),error=ref(''),busy=ref(false)
const group=ref(''),scheduled=ref(false),name=ref('')
const store=computed(()=>props.bridge.library.journal)
const gap=computed(()=>makeCloze({phrase:card.value?.answer,context:context.value||card.value?.answer||''}))
const answer=computed(()=>card.value?.step==='cloze'?gap.value.answer:card.value?.answer)
let timer,token=0,active=false,revision
function save(){
  clearTimeout(timer)
  if(!active||!group.value)return
  const key=group.value
  if(store.value.read('sessions',key)?.revision!==revision){
    active=false;error.value='Another tab changed this review. Reopen Review to resume it.';return
  }
  revision=Date.now()+'-'+Math.random()
  const value=isComplete.value?null:{...snapshot(key,name.value),revision,scheduled:scheduled.value,guess:guess.value,checked:checked.value,correct:correct.value}
  if(!store.value.put('sessions',key,value))error.value='Could not save this review.'
  store.value.drain?.().then(()=>{if(store.value.error())error.value='Your progress could not be written to disk.'})
  if(!value)active=false
}
function suspend(){save();active=false;token++;emit('stop')}
watch(guess,()=>{
  clearTimeout(timer);if(active)timer=setTimeout(save,250)
  // Dictation writes as you speak. Once the word is there, the card is done.
  if(card.value?.step==='say'&&!checked.value&&heardWord(guess.value,answer.value))check()
})
// Say it: the computer's dictation writes into the field (Win + H, or the microphone key on a Mac).
const listening=ref(false)
const system=/Mac/.test(navigator.platform)?'mac':/Win/.test(navigator.platform)?'win':''
const sayPrompt=computed(()=>listening.value?'Say the word':({mac:'Press the microphone key',win:'Press Win + H'}[system]||'Start dictation')+', then say the word')
async function dictate(){
  field.value?.focus()
  await nextTick()
  listening.value=!!await props.bridge.dictate?.()
}
onBeforeUnmount(suspend)
async function prepare(){
  const id=++token,c=card.value
  emit('stop')
  data.value=null;context.value=c?.context||''
  if(!c)return
  busy.value=true
  try{
    if(c.kind==='word'){
      const {data:entry}=await resolveWordLookup(c.answer)
      if(id!==token)return
      data.value=entry
      if(c.step==='cloze'&&c.src&&!c.context)c.context=await props.example(c.src)||''
      if(id!==token)return
      context.value=c.context||''
    }
    if(!checked.value&&(c.step==='say'||c.step==='dictation'||c.step==='spell'&&!data.value?.[2]||c.step==='reverse'&&!data.value?.[1]))emit('speak',c.answer)
  }finally{
    if(id===token){busy.value=false;nextTick(()=>field.value?.focus())}
  }
}
function start(key,label,items,review=false,cached=null){
  if(active)suspend()
  revision=store.value.read('sessions',key)?.revision
  group.value=key;name.value=label;scheduled.value=review
  if(cached)applyCache(cached)
  else init(items)
  guess.value=cached?.guess||'';checked.value=!!cached?.checked;correct.value=!!cached?.correct
  active=true;error.value=''
  save();prepare()
}
function check(reveal=false){
  if(checked.value||busy.value||!card.value||!active)return
  correct.value=!reveal&&(card.value.step==='say'?heardWord(guess.value,answer.value):matchesAnswer(guess.value,answer.value))
  checked.value=true
  if(!correct.value)markWrong()
  save()
}
function advance(grade){
  const c=card.value
  if(!active||!checked.value||!c)return
  save()
  if(!active)return
  if(scheduled.value){
    const lib=props.bridge.library, state=c.state||{},next=schedule(state,grade)
    let ok=true
    if(c.kind==='word'){
      const current=lib.state(c.answer)
      if(current&&(current.status!=='active'||(current.state.reviews||0)!==(state.reviews||0)))ok=false
      else lib.rate(c.answer,'active',next)
    }else if(c.kind==='phrase')ok=props.bridge.study.rate(c.key,state.reviews||0,next)
    else{
      const prior=store.value.read('entries',c.key)
      if(!prior||(prior.state?.reviews||0)!==(state.reviews||0))ok=false
      else ok=store.value.put('entries',c.key,{...prior,state:next})
    }
    if(!ok){error.value='This card changed elsewhere. Its schedule was left unchanged.'}
    if(ok){
      props.bridge.study.count(dayKey(),{reviews:1})
      c.state=next
    }
  }
  props.bridge.study.count(dayKey(),{cards:1,...(c.step==='cloze'?{cloze:1,cardCloze:1,correct:Number(correct.value)}:{})})
  completeCurrent()
  guess.value='';checked.value=correct.value=false
  save();prepare()
  if(isComplete.value)emit('refresh')
}
function retry(){
  const items=session.items.filter(c=>session.wrongIds.includes(c.id))
  start('retry','Retry mistakes',items)
}
defineExpose({start,suspend,save})
</script>
<template>
<section class="exercise9">
  <div class="line9"><b>{{name}}</b><button @click="suspend();emit('finish')">Back to Review</button></div>
  <progress :value="session.index" :max="session.items.length"/>
  <p v-if="error" class="error">{{error}}</p>
  <template v-if="card">
    <small>{{session.index+1}} / {{session.items.length}} · {{modes[card.step]}} · {{card.kind}}</small>
    <div class="cue9">
      <span v-if="busy">Preparing prompt…</span>
      <span v-else-if="card.step==='cloze'&&(gap.before||gap.after)">{{gap.before}}<mark>{{checked?answer:'____'}}</mark>{{gap.after}}</span>
      <span v-else-if="card.step==='say'" class="say9"><b>{{answer}}</b><small v-if="data?.[0]">/{{data[0]}}/</small><small v-if="data?.[1]" lang="zh">{{data[1].split('\n')[0]}}</small><em v-if="context">{{context}}</em></span>
      <span v-else-if="card.step==='followWrite'||card.step==='identify'">{{answer}}</span>
      <span v-else-if="card.step==='spell'&&data?.[2]">{{data[2]}}</span>
      <span v-else-if="card.step==='reverse'&&data?.[1]">{{data[1]}}</span>
      <span v-else>Listen and type · {{answer?.length}} characters</span>
    </div>
    <div class="line9"><small>{{card.source}}</small><button @click="emit('speak',answer)">▶ Hear again</button></div>
    <form v-if="!checked" @submit.prevent="check()">
      <div v-if="card.step==='say'" class="say-field9">
        <textarea id="answer9" ref="field" v-model="guess" rows="2" :placeholder="sayPrompt" autocomplete="off" spellcheck="false" aria-label="What dictation heard"></textarea>
        <button type="button" class="mic9" title="Start or stop dictation" aria-label="Start or stop dictation" @click="dictate"><Mic/></button>
      </div>
      <input v-else-if="card.step!=='identify'" id="answer9" ref="field" v-model="guess" placeholder="Type your answer" autocomplete="off" spellcheck="false">
      <div class="line9">
        <button type="button" @click="check(true)">{{card.step==='say'?'Not heard? Show it':'Reveal answer'}}</button>
        <button class="primary" type="submit" :disabled="busy||(!guess.trim()&&card.step!=='identify')" @click="card.step==='identify'&&(guess=answer)">{{card.step==='identify'?'I remember':'Check answer'}}</button>
      </div>
    </form>
    <div v-else>
      <h3 :class="correct?'success':'error'">{{correct?(card.step==='say'?'Heard it':'Correct'):guess?(card.step==='say'?'Dictation heard · ':'Your answer · ')+guess:'Answer revealed'}}</h3>
      <p v-if="card.step==='say'&&!correct">Listen again, say it slowly, then rate how it went. Dictation also mishears words that were said well.</p>
      <p class="cue9">{{answer}}</p>
      <p v-if="data">{{data[0]}} · {{data[1]||data[2]}}</p>
      <div class="line9" v-if="scheduled"><button v-for="g in ['again','hard','good','easy']" :key="g" @click="advance(g)">{{g}} · {{schedule(card.state,g).days?schedule(card.state,g).days+'d':'10m'}}</button></div>
      <button v-else class="primary" @click="advance()">Next →</button>
    </div>
  </template>
  <template v-else-if="isComplete">
    <h2>Session complete</h2>
    <p>{{session.completedIds.length}} exercises · {{session.wrongIds.length}} missed or revealed</p>
    <button v-if="session.wrongIds.length" class="primary" @click="retry">Retry mistakes</button>
  </template>
</section>
</template>
