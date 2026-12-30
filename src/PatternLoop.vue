<!-- One sentence pattern in three steps: choose its words, rebuild it from memory around playful ideas, use it yourself.
     The last two can be typed or spoken. Nothing on screen has to be typed again. -->
<script setup>
import {getShortcutKey} from './shortcuts.mjs'
import {useShortcuts} from './useShortcuts.js'
const {keyHint,bindings}=useShortcuts()
import {ref,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {Mic,Check,Volume2,Eye,Dices,Pencil} from 'lucide-vue-next'
import EarSetup from './EarSetup.vue'
import {ear,earSetup,system,listensItself,startEar,stopEar,forgetEar,dictation,startDictation} from './ear.js'
import {speakPrompt} from './speak-prompt.mjs'
import {suggestKeep,pieces,template,usable,wordsOf,rightPiece,saidPieces,usedPieces,copied,patternID,patternEntry,addUse,hasUse,reviewed,comesBack} from './patterns.mjs'
import {playful,vocabulary} from './playful.mjs'
import {entriesOf} from './dictionary.mjs'
import {plain} from './academic.mjs'
import {dayKey,extractPattern} from './study.mjs'
import GrammarCheck from './GrammarCheck.vue'
import {checker,checkedHint} from './checker.js'
const props=defineProps({bridge:Object,source:Object,step:Number,options:Object,startSpeaking:Boolean,review:Boolean,left:Number})
const emit=defineEmits(['speak','stop','done','saved','next'])
const store=computed(()=>props.bridge.library.journal)
const text=props.source.text
const entry=ref(store.value.read('entries',patternID(props.source.id)))
const prior=store.value.read('drafts',props.source.id)
const words=wordsOf(text)
const keep=ref(new Set(prior?.keep||entry.value?.keep||suggestKeep(text)))
const source=computed(()=>pieces(text,keep.value))
// The blanks get playful ideas, so the pattern can be practiced without repeating the paper.
// The dictionary tells which blanks are things. Until it answers, the paper's own ideas are shown.
const glosses=ref(null),game=ref({text,keep:[...keep.value],ideas:[]}),rolls=ref(0)
const list=computed(()=>pieces(game.value.text,game.value.keep))
const ideas=computed(()=>{let n=0;return list.value.map(p=>p.stays?null:game.value.ideas[n++]||null)})
const silly=computed(()=>game.value.ideas.some(Boolean))
function roll(){
  const next=glosses.value&&playful(text,[...keep.value],w=>glosses.value.get(w))
  game.value=next&&pieces(next.text,next.keep).length===source.value.length?next:{text,keep:[...keep.value],ideas:[]}
  rolls.value++
}
async function lookUp(){
  const need=vocabulary(text,[])
  try{const found=await entriesOf(need);glosses.value=new Map(need.map((w,i)=>[w,found[i]]))}catch{return}
  // Too late when the sentence is already being rebuilt.
  if(at.value===1||at.value===2&&!checked.value&&!heard.value&&!guesses.value.some(Boolean)||at.value===3&&!anyOwn.value)roll()
}
const pattern=computed(()=>template(text,keep.value))
const category=extractPattern(text)?.category
const ok=computed(()=>usable(source.value))
const draft=ref(prior?.draft||''),failure=ref('')
// A review starts with the recall, even when a draft was left behind.
const at=ref(props.review&&ok.value?2:draft.value.trim()&&ok.value?3:props.step&&ok.value?props.step:1)
const steps=[[1,'Pattern'],[2,'Rebuild'],[3,'Your sentence']]

// Drafts survive closing Zotero, like the rest of the practice.
let timer,dirty=false
function flush(){
  clearTimeout(timer)
  if(!dirty)return
  const value=draft.value.trim()?{model:props.source,draft:draft.value,keep:[...keep.value],template:pattern.value,updated:Date.now()}:null
  if(store.value.put('drafts',props.source.id,value))dirty=false
  else failure.value='Could not save your draft.'
}
watch(draft,()=>{saved.value='';dirty=true;clearTimeout(timer);timer=setTimeout(flush,350)})
defineExpose({flush})

// 1. Pattern
function flip(i,e){
  // After a click with the mouse, Enter goes on instead of changing the word back.
  if(e.detail)main.value.focus()
  const next=new Set(keep.value)
  next.has(i)?next.delete(i):next.add(i)
  keep.value=next
  roll()
}
const punctuation=word=>!/[\p{L}\p{N}]/u.test(word)
function savePattern(){
  const next=patternEntry(props.source,[...keep.value].sort((a,b)=>a-b),entry.value)
  if(!store.value.put('entries',next.id,next)){failure.value='Could not save the pattern.';return false}
  entry.value=next;emit('saved')
  return true
}
function later(){if(savePattern())emit('done','Pattern saved. It comes back '+comesBack(entry.value))}
function open(step){
  if(step>1&&!ok.value)return
  if(at.value===1&&step>1&&!savePattern())return
  emit('stop')
  if(step===2)clear()
  if(step===3&&!anyOwn.value)roll()
  at.value=step
  settle()
}

// 2. Rebuild: the ideas are given, the frame is not.
const guesses=ref([]),bySpeech=ref([]),checked=ref(false),hint=ref(false),fields=ref([])
const heard=ref('')
let caught={}
const gaps=computed(()=>list.value.flatMap((p,i)=>p.stays?[i]:[]))
const right=computed(()=>list.value.map((p,i)=>p.stays&&rightPiece(guesses.value[i]||'',p)))
const score=computed(()=>gaps.value.filter(i=>right.value[i]).length)
function clear(){guesses.value=[];bySpeech.value=[];checked.value=hint.value=false;heard.value='';caught={};before=''}
const initials=t=>t.split(/\s+/).map(w=>w[0]+'…').join(' ')
const gapWidth=(p,i)=>Math.min(34,Math.max(5,p.text.length+3,(guesses.value[i]||'').length+3))+'ch'
let recall=null  // the first try, which decides when the pattern comes back
function check(){recall||={right:score.value,total:gaps.value.length,hint:hint.value};checked.value=true;stopEar();nextTick(()=>main.value?.focus())}
function again(){roll();clear();settle()}
function enter(i){
  const next=gaps.value.find(g=>g>i&&!guesses.value[g]?.trim())??gaps.value.find(g=>!guesses.value[g]?.trim())
  if(next!=null)fields.value[next]?.focus()
  else check()
}
watch(score,n=>{if(at.value===2&&!checked.value&&n&&n===gaps.value.length)check()})
function hearSentence(said){
  if(checked.value)return
  heard.value=said
  const found=saidPieces(game.value.text,list.value,said,caught)
  found.heard.forEach((yes,i)=>{if(yes)caught[i]=(caught[i]||0)+1})
  const next=[...guesses.value],by=[...bySpeech.value]
  for(const i of gaps.value){
    if(found.pieces[i]){if(!rightPiece(next[i]||'',list.value[i])){next[i]=list.value[i].text;by[i]=true}}
    else if(by[i]){next[i]='';by[i]=false}
  }
  guesses.value=next;bySpeech.value=by
}

// 3. Your sentence
// Only the ideas are typed, right in the pattern. A blank left alone keeps its playful idea.
const own3=ref([]),free=ref(!!draft.value.trim()),blanks=ref([])
const anyOwn=computed(()=>own3.value.some(v=>v?.trim()))
// A sentence that starts with your idea still starts with a capital.
const idea=i=>{const t=own3.value[i]?.trim();return !t?list.value[i].text:i||!/^\p{Lu}/u.test(text)?t:t[0].toUpperCase()+t.slice(1)}
const filled=computed(()=>list.value.map((p,i)=>p.open+(p.stays?p.text:idea(i))+p.close+(p.space?' ':'')).join('').trim())
watch(own3,()=>{if(!free.value)draft.value=anyOwn.value?filled.value:''},{deep:true})
const holes=computed(()=>list.value.flatMap((p,i)=>p.stays?[]:[i]))
const holeText=i=>(ideas.value[i]?ideas.value[i].emoji+' ':'')+list.value[i].text
const holeWidth=i=>Math.min(44,Math.max(8,(own3.value[i]||'').length+2,own3.value[i]?0:holeText(i).length+2))+'ch'
function nextHole(i){
  const next=holes.value.find(h=>h>i&&!own3.value[h]?.trim())
  if(next!=null)blanks.value[next]?.focus()
  else save()
}
function shuffle(){roll();if(at.value===1)main.value.focus();else nextTick(()=>blanks.value[holes.value.find(h=>!own3.value[h]?.trim())]?.focus())}
function whole(){draft.value=filled.value;free.value=true;settle()}
const field=ref(),spokenDraft=ref(false),showSource=ref(false),saved=ref(''),saving=ref(false),noted=ref(false)
const used=computed(()=>usedPieces(pattern.value,draft.value))
const missing=computed(()=>used.value.filter(p=>!p.used))
const isCopy=computed(()=>copied(text,draft.value))
const repeated=computed(()=>props.review&&!saved.value&&!!entry.value&&hasUse(entry.value,draft.value))
const savable=computed(()=>draft.value.trim().split(/\s+/).length>2&&!isCopy.value&&!repeated.value)
// In a review the earlier sentences wait, so that the new one is really new.
const uses=computed(()=>props.review&&!saved.value?[]:entry.value?.uses||[])
let rated=false
const grammar=ref()
// The grammar check answers with the sentence to save, at once when it is off or finds nothing.
function save(){
  if(!savable.value||saved.value)return
  stopEar()
  grammar.value.run()
}
async function commit(final){
  if(final!==draft.value){free.value=true;draft.value=final;await nextTick()}
  const base=entry.value||patternEntry(props.source,[...keep.value],null),added=addUse(base,draft.value,spokenDraft.value)
  const next=props.review&&!rated?reviewed(added,recall):added
  if(next!==base){
    if(!store.value.put('entries',next.id,next)){failure.value='Could not save your sentence.';return}
    props.bridge.study.count(dayKey(),{imitation:1,...(props.review&&!rated?{reviews:1}:{})})
  }
  entry.value=next
  clearTimeout(timer);dirty=false
  store.value.put('drafts',props.source.id,null)
  rated=true
  saved.value='Saved. This pattern comes back '+comesBack(next)
  emit('saved')
  nextTick(()=>main.value?.focus())
}
function another(){noted.value=false;draft.value='';own3.value=[];free.value=speaking.value;roll();before='';spokenDraft.value=false;settle()}
async function note(){
  if(saving.value||props.bridge.shared&&!window.confirm('Save your writing as a note in this shared Zotero library?'))return
  saving.value=true
  const s=props.source
  try{
    await props.bridge.library.saveWriting(s.pdf,{phrase:draft.value.trim(),context:text,pattern:pattern.value,page:s.page,key:s.key,section:s.section,label:s.label})
    saved.value='Saved with this pattern and as a Zotero note';noted.value=true
  }catch{failure.value='Could not create a Zotero note for this source.'}
  finally{saving.value=false}
}

// Speaking: once on, it stays on for the next step.
const speaking=ref(!!props.startSpeaking),listening=computed(()=>dictation.state==='on'),main=ref(),spokenField=ref()
const own=computed(()=>listensItself(props.options))
const live=computed(()=>speaking.value&&(own.value?ear.state==='on':listening.value))
const act=computed(()=>at.value===2?'say the whole sentence':'say your own sentence')
const prompt=computed(()=>speakPrompt({system,own:own.value,ear,dictation,act:act.value}))
let before=''  // what the field held when listening began
const take=said=>{
  const all=[before,said].filter(Boolean).join(' ')
  if(at.value===2)hearSentence(all)
  else if(at.value===3&&!saved.value){draft.value=all;if(said.trim())spokenDraft.value=true}
}
async function hear(){
  await nextTick()
  const el=at.value===2?spokenField.value:field.value
  el?.focus()
  before=(at.value===2?heard.value:draft.value).trim()
  if(!own.value)return startDictation(props.bridge)
  emit('stop')
  // Rebuilding helps the recognizer with the paper's terms. Your own sentence is written down as it is heard.
  await startEar({engine:props.options.listenWith,text:take,expect:at.value===2?[plain(game.value.text)]:[]})
}
function pressMic(){
  if(speaking.value&&(own.value?['on','starting'].includes(ear.state):dictation.state!=='ended')){speaking.value=false;stopEar();return settle()}
  speaking.value=true
  // A spoken sentence is written down as a whole.
  if(at.value===3)free.value=true
  hear()
}
// The download question took the focus with it when it closed.
watch(earSetup,async on=>{if(!on&&speaking.value){await nextTick();(at.value===2?spokenField.value:field.value)?.focus()}})
async function useSystemDictation(){props.options.listenWith='system';await nextTick();speaking.value=true;hear()}
// Correcting the words by hand: what was heard so far is final.
function edited(e){
  before=e.target.value
  if(own.value)forgetEar()
  if(at.value===2)hearSentence(before)
  else{draft.value=before;if(speaking.value&&!own.value)spokenDraft.value=true}
}
async function settle(){
  stopEar()
  if(at.value===3&&speaking.value)free.value=true
  await nextTick()
  if(at.value>1&&speaking.value&&!checked.value&&!saved.value)return hear()
  if(at.value===2&&!checked.value)fields.value[gaps.value[0]]?.focus()
  else if(at.value===3&&!saved.value)(free.value?field.value:blanks.value[holes.value[0]])?.focus()
  else main.value?.focus()
}
function key(e){
  if(e.isComposing||e.keyCode===229)return
  if(bindings.value.speak&&getShortcutKey(e)===bindings.value.speak&&at.value>1){
    e.preventDefault();e.stopPropagation()
    if(!e.repeat)pressMic()
    return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key!=='Enter'||e.shiftKey||e.target.closest('button,summary'))return
  e.preventDefault()
  if(at.value===1)open(2)
  else if(at.value===2){
    if(checked.value)open(3)
    else if(e.target.dataset.gap!=null)enter(Number(e.target.dataset.gap))
    else check()
  }else if(saved.value)emit(props.review&&props.left?'next':'done')
  else if(e.target.dataset.hole!=null)nextHole(Number(e.target.dataset.hole))
  else save()
}
onMounted(()=>{settle();lookUp()})
onBeforeUnmount(()=>{flush();stopEar()})
</script>
<template>
<section ref="main" class="loop" tabindex="-1" @keydown="key">
  <ol class="loop-steps">
    <li v-for="[n,name] in steps" :key="n"><button :aria-current="at===n?'step':null" :class="{selected:at===n}" :disabled="n>1&&!ok" @click="open(n)"><i>{{n}}</i>{{name}}</button></li>
  </ol>
  <p v-if="failure" class="error" role="alert">{{failure}}</p>

  <template v-if="at===1">
    <h2>Which words make the pattern?</h2>
    <p class="loop-hint">The bold words stay. The rest become blanks for your own ideas. Click a word to change it.</p>
    <p class="loop-text"><template v-for="(w,i) in words" :key="i"><span v-if="punctuation(w.word)">{{w.word}}</span><button v-else :class="{stays:keep.has(i)}" :aria-pressed="keep.has(i)" @click="flip(i,$event)">{{w.word}}</button>{{w.nextSpace?' ':''}}</template></p>
    <div class="loop-pattern"><small>{{category?'Pattern: '+category.toLowerCase():'Pattern'}}</small>
      <p v-if="silly" class="loop-play" :key="rolls"><template v-for="(p,i) in list" :key="i">{{p.open}}<template v-if="p.stays">{{p.text}}</template><span v-else class="idea"><i v-if="ideas[i]" aria-hidden="true">{{ideas[i].emoji}}</i>{{p.text}}</span>{{p.close}}{{p.space?' ':''}}</template></p>
      <p v-else>{{pattern}}</p>
      <button v-if="silly" class="loop-dice" title="Other ideas" aria-label="Other ideas" @click="shuffle"><Dices :key="rolls"/></button></div>
    <p v-if="!ok" class="error">Keep at least one word and leave at least one blank.</p>
    <div class="loop-actions"><button :disabled="!ok" @click="later">Save for later</button><button id="loop-next" class="primary" :disabled="!ok" @click="open(2)">Rebuild it from memory<small>Enter</small></button></div>
  </template>

  <template v-else-if="at===2">
    <h2>{{checked?(score===gaps.length?'You rebuilt it':score+' of '+gaps.length+' parts match the paper'):'Rebuild the sentence'}}</h2>
    <p class="loop-hint">{{checked?(score===gaps.length?'Now use the same pattern for your own work.':'Other wording can be right too. Notice how the paper says it.'):speaking?'Say the whole sentence. The missing parts fill in when they are heard.':(silly?'New ideas, same pattern. ':'The ideas are here. ')+'Fill in the words that connect them, or say the whole sentence.'}}</p>
    <p class="loop-text rebuild"><template v-for="(p,i) in list" :key="i">{{p.open}}<span v-if="!p.stays" class="idea"><i v-if="ideas[i]" aria-hidden="true">{{ideas[i].emoji}}</i>{{p.text}}</span>
      <template v-else-if="checked"><del v-if="!right[i]&&guesses[i]?.trim()">{{guesses[i].trim()}}</del>{{!right[i]&&guesses[i]?.trim()?' ':''}}<b :class="right[i]?'right':'missed'">{{p.text}}</b></template>
      <input v-else :ref="el=>{fields[i]=el}" :data-gap="i" v-model="guesses[i]" :style="{width:gapWidth(p,i)}" :placeholder="hint?initials(p.text):''" :aria-label="'Missing words '+(gaps.indexOf(i)+1)" autocomplete="off" autocapitalize="off" spellcheck="false" @input="bySpeech[i]=false">{{p.close}}{{p.space?' ':''}}</template></p>
    <template v-if="!checked">
      <EarSetup v-if="speaking&&earSetup" :bridge="bridge" @system="useSystemDictation"/>
      <div v-else-if="speaking" class="loop-say"><textarea ref="spokenField" :value="heard" rows="2" :placeholder="prompt" aria-label="What was heard" autocomplete="off" spellcheck="false" @input="edited"></textarea></div>
      <div class="loop-actions">
        <button class="loop-mic mic" :class="{live,selected:speaking}" :aria-pressed="speaking" :style="{'--level':ear.level.toFixed(2)}" :title="'Say it instead of typing'+keyHint('speak')" @click="pressMic"><Mic/>{{speaking?'Speaking':'Say it'}}</button>
        <button :disabled="hint" @click="hint=true">First letters</button>
        <button id="loop-check" class="primary" @click="check">Check<small>Enter</small></button>
      </div>
    </template>
    <div v-else class="loop-actions"><button @click="emit('speak',game.text)"><Volume2/>Hear it</button><button @click="again">Try again</button><button id="loop-use" class="primary" @click="open(3)">Write your own<small>Enter</small></button></div>
  </template>

  <template v-else>
    <h2>{{saved?'Your sentence':review?'Use it in a new sentence':'Now make it yours'}}</h2>
    <template v-if="!free">
      <p v-if="!saved" class="loop-hint">Put your own ideas in the blanks. A blank you leave keeps its {{silly?'silly':'old'}} one.</p>
      <p class="loop-text own"><template v-for="(p,i) in list" :key="i">{{p.open}}<template v-if="p.stays">{{p.text}}</template>
        <b v-else-if="saved">{{idea(i)}}</b>
        <input v-else :ref="el=>{blanks[i]=el}" :data-hole="i" v-model="own3[i]" :style="{width:holeWidth(i)}" :placeholder="holeText(i)" :aria-label="'Your idea instead of '+p.text" autocomplete="off" spellcheck="false">{{p.close}}{{p.space?' ':''}}</template></p>
    </template>
    <div v-else class="loop-pattern"><small>Pattern</small><p>{{pattern}}</p></div>
    <button v-if="!saved&&!showSource" class="loop-link" @click="showSource=true"><Eye/>Show the paper's sentence</button><p v-else-if="showSource" class="loop-source">{{text}}</p>
    <EarSetup v-if="speaking&&earSetup&&!saved" :bridge="bridge" @system="useSystemDictation"/>
    <textarea v-if="free" id="loop-draft" ref="field" class="loop-draft" :value="draft" rows="3" :readonly="!!saved" :placeholder="speaking?prompt:'Write one sentence about your own research'" aria-label="Your sentence" @input="edited"></textarea>
    <p v-if="free&&draft.trim()" class="loop-used"><span v-for="(p,i) in used" :key="i" :class="{used:p.used}"><Check v-if="p.used"/>{{p.text}}</span></p>
    <p v-if="free||saved||isCopy||repeated" class="loop-hint" role="status">{{saved?saved+'.':repeated?'You wrote this sentence before. Write a new one.':isCopy?'This is the paper\'s sentence. Change the ideas to your own.':draft.trim()&&missing.length?'Pale words from the pattern are not in your sentence yet. You can save it anyway.':'The pattern words are checked. '+checkedHint}}</p>
    <GrammarCheck v-if="!saved" ref="grammar" :text="draft" @done="commit"/>
    <div v-if="!saved&&!grammar?.found" class="loop-actions">
      <button class="loop-mic mic" :class="{live,selected:speaking}" :aria-pressed="speaking" :style="{'--level':ear.level.toFixed(2)}" :title="'Say it instead of typing'+keyHint('speak')" @click="pressMic"><Mic/>{{speaking?'Speaking':'Say it'}}</button>
      <button v-if="!free&&silly" @click="shuffle"><Dices :key="rolls"/>Other ideas</button>
      <button v-if="!free" @click="whole"><Pencil/>Edit the whole sentence</button>
      <button id="loop-save" class="primary" :disabled="!savable||checker.busy" @click="save">{{checker.busy?'Checking…':'Save'}}<small>Enter</small></button>
    </div>
    <div v-else-if="saved" class="loop-actions">
      <button @click="emit('speak',draft)"><Volume2/>Hear it</button>
      <button v-if="bridge.writable&&!noted" :disabled="saving" @click="note">Save as Zotero note</button>
      <button @click="another">Write another</button>
      <button v-if="review&&left" id="loop-done" class="primary" @click="emit('next')">Next pattern · {{left}} left<small>Enter</small></button><button v-else id="loop-done" class="primary" @click="emit('done')">Done<small>Enter</small></button>
    </div>
    <div v-if="uses.length" class="loop-uses"><small>Your sentences with this pattern</small><p v-for="u in [...uses].reverse()" :key="u.at">{{u.text}}<Mic v-if="u.spoken" aria-label="Spoken"/></p></div>
  </template>
</section>
</template>
