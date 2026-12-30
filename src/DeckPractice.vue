<!-- TypeWords usePracticeSentenceSession with local speech, ECDICT and review schedules. -->
<script setup>
import {ref,computed,nextTick,watch,onMounted,onBeforeUnmount} from 'vue'
import {usePracticeSentenceSession} from './usePracticeSentenceSession'
import {makeCloze,matchesAnswer,schedule,interval,dayKey,spellDiff} from './study.mjs'
import {resolveWordLookup} from './dictionary.mjs'
import {modes,streakOf} from './learning.mjs'
import {heardWord} from './speaking.mjs'
import {ear,earSetup as setup,system,listensItself,startEar,stopEar,forgetEar,dictation,startDictation} from './ear.js'
import {speakPrompt} from './speak-prompt.mjs'
import EarSetup from './EarSetup.vue'
import {Mic,Volume2,Undo2,CheckCheck,Trash2,ExternalLink,Settings2,CalendarClock} from 'lucide-vue-next'
const props=defineProps({bridge:Object,example:Function,options:Object})
// Reading a word on its own follows "Pronounce words"; cards whose question is the sound always speak.
const sound=()=>props.options?.wordSound!==false
const emit=defineEmits(['finish','speak','stop','refresh','settings'])
const {session,currentItem:card,isComplete,init,applyCache,markWrong,completeCurrent,snapshot}=usePracticeSentenceSession()
const guess=ref(''),checked=ref(false),correct=ref(false),data=ref(null),context=ref(''),field=ref(),error=ref(''),busy=ref(false)
const group=ref(''),scheduled=ref(false),name=ref(''),known=ref(''),root=ref()
// Meet and Meaning cards are flipped and rated, like Anki: nothing is typed while the word is on screen.
const flips=computed(()=>['meet','recall','produce'].includes(card.value?.step))
// Recall the word: the meaning is the question and the word the answer, so it is read on the back.
const reverse=computed(()=>card.value?.step==='produce')
const opt=computed(()=>props.options||{})
// Sentence on the front: shown, behind a tap (like an Anki hint), or hidden. The back always has it.
const peek=ref(false)
const sentence=computed(()=>!!context.value&&(checked.value||opt.value.cardSentence!=='tap'&&opt.value.cardSentence!=='hide'||peek.value&&opt.value.cardSentence==='tap'))
const meaning=computed(()=>(data.value?.[1]||'').split('\n').filter(Boolean).slice(0,3))
const english=computed(()=>(data.value?.[2]||'').split('\n')[0])
const shownMeaning=computed(()=>opt.value.cardMeaning==='en'&&english.value?[]:meaning.value)
const shownEnglish=computed(()=>opt.value.cardMeaning==='zh'&&meaning.value.length?'':english.value)
const hint=computed(()=>meaning.value[0]||english.value)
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
  const value=isComplete.value?null:{...snapshot(key,name.value),revision,scheduled:scheduled.value,guess:guess.value,checked:checked.value,correct:correct.value,known:known.value}
  if(!store.value.put('sessions',key,value))error.value='Could not save this review.'
  store.value.drain?.().then(()=>{if(store.value.error())error.value='Your progress could not be written to disk.'})
  if(!value)active=false
}
function suspend(){stopEar();save();active=false;token++;emit('stop')}
watch(guess,()=>{
  clearTimeout(timer);if(active)timer=setTimeout(save,250)
  // Dictation writes as you speak. Once the word is there, the card is done.
  if(card.value?.step==='say'&&!checked.value&&heardWord(guess.value,answer.value))check()
  // A word typed right needs no Enter, as in Eudic: the card checks itself and moves on.
  else if(card.value?.kind==='word'&&['cloze','dictation','reverse','spell'].includes(card.value.step)&&!checked.value&&matchesAnswer(guess.value,answer.value))check()
})
let autoTimer
// Right answers move on by themselves, rated Good; Undo brings the card back to rate it differently.
// Spelling mistakes are shown letter by letter; dictation text and long sentences are not.
const diff=computed(()=>checked.value&&!correct.value&&guess.value.trim()&&card.value?.kind==='word'&&card.value.step!=='say'?spellDiff(guess.value,answer.value):null)
const autoNext=computed(()=>checked.value&&correct.value&&card.value?.kind==='word'&&!flips.value)
// Say it: the plugin listens itself where it may (ear.js). On a Mac the computer's dictation writes into the field.
const own=computed(()=>listensItself(props.options))
const sayPrompt=computed(()=>speakPrompt({system,own:own.value,ear,dictation,act:'say the word'}))
// Try saying the word on any flash card: dictation writes into a small field and we say whether it heard it.
const trying=ref(false),said=ref(''),tryField=ref()
const saidOk=computed(()=>!!said.value.trim()&&heardWord(said.value,answer.value))
async function trySay(){
  trying.value=true;said.value=''
  await nextTick();tryField.value?.focus()
  await hear(said)
}
async function dictate(){
  field.value?.focus()
  await nextTick()
  await hear(guess)
}
async function useSystemDictation(){
  props.options.listenWith='system'
  await nextTick()
  return trying.value?trySay():dictate()
}
async function hear(into){
  // On Windows the same shortcut also turns dictation off.
  if(!own.value)return system==='mac'&&dictation.state==='on'?stopEar():startDictation(props.bridge)
  if(['on','starting'].includes(ear.state))return stopEar()
  into.value=''
  emit('stop')  // a voice still reading the word would be left out, and you with it
  return startEar({engine:props.options.listenWith,text:text=>{into.value=text},expect:[answer.value]})
}
// Heard, answered or gone: the microphone is no longer needed.
watch([saidOk,checked,card],()=>{if(trying.value||card.value?.step==='say')stopEar()})
onBeforeUnmount(()=>{stopEar();suspend()})
async function prepare(){
  const id=++token,c=card.value
  emit('stop')
  data.value=null;context.value=c?.context||'';trying.value=false;said.value='';peek.value=false
  if(!c)return
  busy.value=true
  try{
    if(c.kind==='word'){
      const {data:entry}=await resolveWordLookup(c.answer)
      if(id!==token)return
      data.value=entry
      if(c.src&&!c.context)c.context=await props.example(c.src)||''
      if(id!==token)return
      context.value=c.context||''
      // A blank needs a sentence; without one the word is recalled from its meaning or its sound.
      if(c.step==='cloze'&&!gap.value.before&&!gap.value.after)c.step=entry?.[1]?'reverse':'dictation'
    }
    if(!checked.value&&(flips.value&&!reverse.value&&sound()||c.step==='say'||c.step==='dictation'||c.step==='spell'&&!data.value?.[2]||c.step==='reverse'&&!data.value?.[1]))emit('speak',c.answer)
  }finally{
    if(id===token){busy.value=false;nextTick(()=>(flips.value?root.value:field.value)?.focus())}
  }
}
function start(key,label,items,review=false,cached=null){
  if(active)suspend()
  revision=store.value.read('sessions',key)?.revision
  group.value=key;name.value=label;scheduled.value=review;history.value=[];notice.value=''
  if(cached)applyCache(cached)
  else init(items)
  guess.value=cached?.guess||'';checked.value=!!cached?.checked;correct.value=!!cached?.correct;known.value=cached?.known||''
  active=true;error.value=''
  save();prepare()
}
// Meet: Know / Not sure / Don't know, then the back of the card. Meaning: just flip it.
function flip(answer='yes'){
  if(checked.value||busy.value||!card.value||!active)return
  known.value=answer;correct.value=answer==='yes';checked.value=true
  if(reverse.value&&sound())emit('speak',card.value.answer)
  root.value?.focus();save()
}
function check(reveal=false){
  if(flips.value)return flip()
  if(checked.value||busy.value||!card.value||!active)return
  correct.value=!reveal&&(card.value.step==='say'?heardWord(guess.value,answer.value):matchesAnswer(guess.value,answer.value))
  checked.value=true
  if(!correct.value)markWrong()
  // A word you had to produce is read once you see the answer; the others are read when the card loads.
  if(sound()&&card.value.kind==='word'&&['cloze','reverse','spell'].includes(card.value.step))emit('speak',answer.value)
  nextTick(()=>root.value?.focus());save()
  clearTimeout(autoTimer)
  if(autoNext.value){const c=card.value;autoTimer=setTimeout(()=>{if(card.value===c&&checked.value&&active)rate('good')},900)}
}
// Undo, as in Anki: each step keeps what it changed, so the last card can be shown again.
const history=ref([]),notice=ref('')
let noticeTimer
function say(text){notice.value=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.value='',4000)}
function remember(c,label){
  const lib=props.bridge.library
  // A phrase's schedule cannot be put back, so its rating is final.
  if(c.kind==='phrase'&&scheduled.value&&!c.again){history.value=[];return}
  history.value.push({label,index:session.index,items:[...session.items],wrong:[...session.wrongIds],done:[...session.completedIds],
    card:{...c,state:c.state&&{...c.state}},word:c.kind==='word'?lib.state(c.answer):null,entry:c.kind==='sentence'?store.value.read('entries',c.key):null})
  if(history.value.length>50)history.value.shift()
}
function undo(){
  clearTimeout(autoTimer)
  const h=history.value.pop()
  if(!h||!active)return
  const lib=props.bridge.library,c=h.card
  if(c.kind==='word'){
    if(h.word)lib.rate(c.answer,h.word.status||'active',h.word.state||{})
    else lib.rate(c.answer,'active',c.state||{})
  }else if(c.kind==='sentence'&&h.entry)store.value.put('entries',c.key,h.entry)
  if(h.counts)props.bridge.study.count(h.day,Object.fromEntries(Object.entries(h.counts).map(([k,v])=>[k,-v])))
  h.items[h.index]=c
  session.items=h.items
  session.wrongIds=h.wrong;session.completedIds=h.done;session.index=h.index
  guess.value='';checked.value=correct.value=false;known.value=''
  say('Undone: '+h.label)
  save();prepare()
}
// Leave the word out of practice: Mastered keeps it in the notebook as known, Remove hides it there.
function retire(status){
  const c=card.value
  if(!active||!c||c.kind!=='word')return
  remember(c,{mastered:'mastered ',ignored:'removed ',skip:'skipped '}[status]+c.answer)
  // Skip moves the due date to tomorrow morning and leaves the rest of the schedule, like Anki's Bury.
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);tomorrow.setHours(4,0,0,0)
  if(status==='skip')props.bridge.library.rate(c.answer,'active',{...(c.state||{}),due:tomorrow.getTime()})
  else props.bridge.library.rate(c.answer,status,c.state||{})
  const base=c.id.split('~')[0].split(':')[0]
  for(let i=session.items.length-1;i>session.index;i--)if(session.items[i].id.split('~')[0].split(':')[0]===base)session.items.splice(i,1)
  completeCurrent()
  guess.value='';checked.value=correct.value=false;known.value=''
  say({mastered:'Marked as mastered. It leaves your reviews.',ignored:'Removed. Find it under Hidden in the notebook.',skip:'Skipped until tomorrow.'}[status])
  save();prepare()
  if(isComplete.value)emit('refresh')
}
function openSource(){
  const s=card.value?.src
  if(s?.pdf)props.bridge.library.source(s.pdf,s.page,s.annotation)
}
// Today's numbers added by a rating are kept with its undo step, so Undo takes them back too.
function tally(values){
  const day=dayKey(),last=history.value.at(-1),h=last?.card.id===card.value?.id&&last.index===session.index?last:null
  props.bridge.study.count(day,values)
  if(h&&!h.counts){h.counts={};h.day=day}
  if(h)for(const [k,v] of Object.entries(values))h.counts[k]=(h.counts[k]||0)+v
}
function advance(grade){
  clearTimeout(autoTimer)
  const c=card.value
  if(!active||!checked.value||!c)return
  save()
  if(!active)return
  remember(c,'rating of '+c.answer)
  if(grade==='again')markWrong()
  if(scheduled.value&&!c.again){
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
      tally({reviews:1,...(c.step==='meet'?{newWords:1}:{}),
        // Remembered: a word met on an earlier review, and right this time. A first meeting is no memory yet.
        ...(c.kind==='word'&&state.reviews?{recallTried:1,recalled:Number(grade!=='again'&&(flips.value||correct.value))}:{})})
      c.state=next
    }
  }
  tally({cards:1,...(c.step==='cloze'?{cloze:1,cardCloze:1,correct:Number(correct.value)}:{})})
  // Like Anki's learning steps, a card you missed comes back before the session ends.
  // Twice is enough in one sitting; after that the review schedule brings it back.
  const base=c.id.split('~')[0],seen=session.items.filter(i=>i.id.split('~')[0]===base).length
  if(seen<3&&(grade==='again'||!grade&&!correct.value&&!flips.value))session.items.push({...c,step:c.step==='meet'?'recall':c.step,id:c.id+'~'+session.items.length,again:true})
  completeCurrent()
  guess.value='';checked.value=correct.value=false;known.value=
  save();prepare()
  if(isComplete.value)emit('refresh')
}
const firsts=computed(()=>session.items.filter(c=>!c.again))
const missed=computed(()=>firsts.value.filter(c=>session.wrongIds.includes(c.id)).length)
// What a rating means for the next review, shown on each button.
const after=g=>interval(card.value?.state||{},g)
// A card seen again in the same session was rated already, so it is only practiced.
const rating=computed(()=>scheduled.value&&!card.value?.again)
const grades=[['again','Again'],['hard','Hard'],['good','Good'],['easy','Easy']]
const suggested=computed(()=>correct.value?'good':'again')
// Meet: what you said decides the rating; you can still say you were wrong.
const meetGrade=computed(()=>({yes:'good',unsure:'hard',no:'again'})[known.value]||'again')
function rate(g){advance(rating.value||g==='again'?g:undefined)}
function key(e){
  if(!active||!root.value?.offsetParent)return
  if((e.key==='z'&&(e.ctrlKey||e.metaKey)||e.key==='u'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)&&history.value.length&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();undo();return}
  if(!card.value||busy.value||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target.closest?.('.try9'))return
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
  if(typing&&!checked.value)return
  const n=Number(e.key)
  if(!checked.value&&card.value.step==='meet'&&n>=1&&n<=3){e.preventDefault();flip(['no','unsure','yes'][n-1]);return}
  if(!checked.value&&(e.key==='s'||e.key==='S')&&opt.value.cardSentence==='tap'&&context.value){e.preventDefault();peek.value=true;return}
  if(!checked.value&&(card.value.step==='recall'||card.value.step==='produce')&&(e.key===' '||e.key==='Enter')){e.preventDefault();flip();return}
  if(!checked.value)return
  if(card.value.step==='meet'&&(e.key===' '||e.key==='Enter')){e.preventDefault();rate(meetGrade.value);return}
  if(rating.value&&card.value.step!=='meet'&&n>=1&&n<=4){e.preventDefault();rate(grades[n-1][0]);return}
  // Space takes the highlighted rating, as in Anki.
  if(rating.value&&(e.key===' '||e.key==='Enter')){e.preventDefault();rate(flips.value?'good':suggested.value);return}
  if(!rating.value&&(e.key===' '||e.key==='Enter')){e.preventDefault();rate(flips.value&&!correct.value?'again':'good');return}
  if(!rating.value&&flips.value&&n===1){e.preventDefault();rate('again')}
}
onMounted(()=>window.addEventListener('keydown',key))
onBeforeUnmount(()=>window.removeEventListener('keydown',key))
function retry(){
  const items=firsts.value.filter(c=>session.wrongIds.includes(c.id)).map(c=>({...c,step:c.step==='meet'?'recall':c.step}))
  start('retry','Retry mistakes',items)
}
defineExpose({start,suspend,save})
</script>
<template>
<section class="exercise9" ref="root" tabindex="-1">
  <div class="line9"><b>{{name}}</b><span class="tools9"><button class="icon9" title="Card options" aria-label="Card options" @click="emit('settings')"><Settings2/></button><button @click="suspend();emit('finish')">Back to Review</button></span></div>
  <progress :value="session.index" :max="session.items.length"/>
  <p v-if="error" class="error">{{error}}</p>
  <template v-if="card">
    <div class="deck-meta9"><span class="deck-kind9" :class="card.step">{{card.again?'Again · ':''}}{{modes[card.step]}}</span><small>{{session.index+1}} / {{session.items.length}}</small></div>
    <!-- Meet and Meaning: the front is the word in your sentence. Recall the word: the front is its meaning. -->
    <div v-if="flips" class="flash9" :class="{back:checked}">
      <span v-if="busy" class="soft9">Preparing card…</span>
      <template v-else>
        <template v-if="reverse&&!checked">
          <div class="mean9">
            <p v-for="m in shownMeaning" :key="m" lang="zh">{{m}}</p>
            <p v-if="shownEnglish" class="en9">{{shownEnglish}}</p>
            <p v-if="!shownMeaning.length&&!shownEnglish" class="soft9">No dictionary entry. Recall it from the sentence.</p>
          </div>
          <p v-if="sentence&&(gap.before||gap.after)" class="ctx9">{{gap.before}}<span class="gap9">{{gap.answer.replace(/\S/g,'_')}}</span>{{gap.after}}</p>
        </template>
        <template v-else>
          <b class="head9">{{answer}}</b>
          <div class="sound9">
            <small v-if="data?.[0]" class="ipa9">/{{data[0]}}/</small>
            <button class="icon9" title="Hear it" aria-label="Hear it" @click="emit('speak',answer)"><Volume2/></button>
            <button class="icon9" :class="{on:trying,mic:1,live:trying&&ear.state==='on'}" title="Say it to check your pronunciation" aria-label="Say it" :style="{'--level':ear.level.toFixed(2)}" @click="trySay"><Mic/></button>
          </div>
          <EarSetup v-if="trying&&setup" :bridge="bridge" @system="useSystemDictation"/>
          <div v-else-if="trying" class="try9"><textarea ref="tryField" v-model="said" rows="1" :placeholder="sayPrompt" @input="forgetEar" spellcheck="false" aria-label="What was heard"></textarea><b v-if="saidOk" class="success">✓ Heard it</b><small v-else-if="said.trim()">Heard “{{said.trim()}}”. Try again.</small></div>
          <template v-if="sentence">
            <p v-if="gap.before||gap.after" class="ctx9">{{gap.before}}<mark>{{gap.answer}}</mark>{{gap.after}}</p>
            <p v-else class="ctx9">{{context}}</p>
          </template>
        </template>
        <button v-if="context&&!sentence&&opt.cardSentence==='tap'" class="peek9" @click="peek=true">Show the sentence<small>S</small></button>
        <div v-if="checked" class="back9">
          <p v-for="m in shownMeaning" :key="m" lang="zh">{{m}}</p>
          <p v-if="shownEnglish" class="en9">{{shownEnglish}}</p>
          <p v-if="!data" class="soft9">{{answer.includes(' ')?'No dictionary entry for this collocation. Write its meaning in the highlight comment in Zotero.':'No dictionary entry. Write its meaning in the highlight comment in Zotero.'}}</p>
          <p v-if="card.comment" class="note9">{{card.comment}}</p>
        </div>
      </template>
    </div>
    <div v-else class="cue9">
      <span v-if="busy">Preparing prompt…</span>
      <span v-else-if="card.step==='cloze'&&(gap.before||gap.after)">{{gap.before}}<mark>{{checked?answer:'____'}}</mark>{{gap.after}}<small v-if="card.kind==='word'&&hint" class="hint9" lang="zh">{{hint}}</small></span>
      <span v-else-if="card.step==='say'" class="say9"><b>{{answer}}</b><small v-if="data?.[0]">/{{data[0]}}/</small><small v-if="data?.[1]" lang="zh">{{data[1].split('\n')[0]}}</small><em v-if="context">{{context}}</em></span>
      <span v-else-if="card.step==='followWrite'">{{answer}}</span>
      <span v-else-if="card.step==='spell'&&data?.[2]">{{data[2]}}</span>
      <span v-else-if="card.step==='reverse'&&data?.[1]" lang="zh">{{data[1].split('\n')[0]}}</span>
      <span v-else>Listen and type · {{answer?.length}} letters<small v-if="card.kind==='word'&&hint" class="hint9" lang="zh">{{hint}}</small></span>
    </div>
    <div class="acts9">
      <button v-if="card.src?.pdf" class="link9" :title="'Open '+(card.source||'the paper')+' at this word'" @click="openSource"><span>{{card.source}}</span><ExternalLink/></button>
      <small v-else>{{card.source}}</small>
      <span class="tools9">
        <button v-if="!flips" class="icon9" title="Hear it again" aria-label="Hear it again" @click="emit('speak',answer)"><Volume2/></button>
        <button class="icon9" :disabled="!history.length" :title="history.length?'Undo '+history.at(-1).label+(system==='mac'?' (U or ⌘Z)':' (U or Ctrl + Z)'):'Nothing to undo'" aria-label="Undo" @click="undo"><Undo2/></button>
        <template v-if="card.kind==='word'">
          <button v-if="rating" class="icon9" title="Skip until tomorrow" aria-label="Skip until tomorrow" @click="retire('skip')"><CalendarClock/></button>
          <button class="icon9" title="Mastered: I know this word, stop reviewing it" aria-label="Mark as mastered" @click="retire('mastered')"><CheckCheck/></button>
          <button class="icon9" title="Remove from the notebook (it moves to Hidden)" aria-label="Remove from the notebook" @click="retire('ignored')"><Trash2/></button>
        </template>
      </span>
    </div>
    <p v-if="notice" class="notice9" role="status">{{notice}}<button v-if="history.length&&!notice.startsWith('Undone')" @click="undo">Undo</button></p>
    <template v-if="!checked&&flips">
      <div v-if="card.step==='meet'" class="grades meet9">
        <button @click="flip('no')">Don't know<small>1</small></button>
        <button @click="flip('unsure')">Not sure<small>2</small></button>
        <button class="primary" @click="flip('yes')">Know it<small>3</small></button>
      </div>
      <div v-else class="line9 reveal9"><span class="soft9">{{reverse?'Say or think of the word, then look.':'Recall what it means, then look.'}}</span><button class="primary" :disabled="busy" @click="flip()">{{reverse?'Show the word':'Show meaning'}}<small>Space</small></button></div>
    </template>
    <form v-else-if="!checked" @submit.prevent="check()">
      <EarSetup v-if="card.step==='say'&&setup" :bridge="bridge" @system="useSystemDictation"/>
      <div v-else-if="card.step==='say'" class="say-field9">
        <textarea id="answer9" ref="field" v-model="guess" rows="2" :placeholder="sayPrompt" autocomplete="off" spellcheck="false" aria-label="What was heard"></textarea>
        <button type="button" class="mic9 mic" :class="{live:ear.state==='on'||system==='mac'&&dictation.state==='on'}" :style="{'--level':ear.level.toFixed(2)}" title="Start or stop listening" aria-label="Start or stop listening" @click="dictate"><Mic/></button>
      </div>
      <input v-else id="answer9" ref="field" v-model="guess" placeholder="Type your answer" autocomplete="off" spellcheck="false">
      <div class="line9">
        <button type="button" @click="check(true)">{{card.step==='say'?'Not heard? Show it':"I don't remember"}}</button>
        <button class="primary" type="submit" :disabled="busy||!guess.trim()">Check answer</button>
      </div>
    </form>
    <div v-else>
      <template v-if="card.step==='meet'">
        <p class="verdict9">{{({yes:'You know it. Check the meaning above.',unsure:'Read the meaning, then keep going.',no:'Read it once more. It comes back before the session ends.'})[known]}}</p>
        <div class="line9">
          <button v-if="known==='yes'" @click="rate('again')">I was wrong</button>
          <button class="primary" @click="rate(meetGrade)">Next<small>Space</small></button>
        </div>
      </template>
      <template v-else>
        <template v-if="!flips">
          <h3 :class="correct?'success':'error'">{{correct?(card.step==='say'?'Heard it':autoNext?'✓ Correct · next card…':'Correct'):guess?(card.step==='say'?'Heard · '+guess:'Not quite'):'Answer revealed'}}</h3>
          <p v-if="card.step==='say'&&!correct">Listen again, say it slowly, then rate how it went. Speech recognition also mishears words that were said well.</p>
          <!-- Which letters went wrong: red in what you typed, underlined in the answer. -->
          <div v-if="diff" class="diff9">
            <p><small>You typed</small><span><i v-for="(c,n) in diff.typed" :key="n" :class="{bad:!c.ok}">{{c.t}}</i></span></p>
            <p><small>Answer</small><span><i v-for="(c,n) in diff.answer" :key="n" :class="{miss:!c.ok}">{{c.t}}</i></span><small v-if="data?.[0]" class="ipa9"> /{{data[0]}}/</small></p>
          </div>
          <p v-else class="cue9">{{answer}}<small v-if="data?.[0]" class="ipa9"> /{{data[0]}}/</small></p>
          <p v-if="data&&!(card.kind==='word'&&hint&&card.step!=='spell')" lang="zh">{{(data[1]||data[2]||'').split('\n')[0]}}</p>
        </template>
        <div v-if="autoNext" class="line9"><span class="soft9">Rated Good. Press U to undo.</span><button class="primary" @click="rate('good')">Next<small>Space</small></button></div>
        <div v-else-if="rating" class="grades">
          <button v-for="([g,label],i) in grades" :key="g" :class="{primary:g===(flips?'good':suggested)}" @click="rate(g)">{{label}}<small>{{after(g)}} · {{i+1}}</small></button>
        </div>
        <div v-else-if="!autoNext" class="line9">
          <button v-if="flips" @click="rate('again')">Again<small>1</small></button>
          <span v-else></span>
          <button class="primary" @click="rate(flips&&!correct?'again':'good')">{{flips?'Got it':'Next'}}<small>Space</small></button>
        </div>
      </template>
    </div>
  </template>
  <template v-else-if="isComplete">
    <h2>Session complete</h2>
    <p>{{firsts.length}} {{firsts.length===1?'card':'cards'}} · {{firsts.length-missed}} remembered · {{missed}} to see again</p>
    <div class="line9"><button v-if="history.length" @click="undo"><Undo2/> Undo last card</button><button v-if="missed" class="primary" @click="retry">Go over the {{missed}} again</button></div>
  </template>
</section>
</template>
