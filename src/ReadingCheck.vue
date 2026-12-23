<!-- Reading for the main point: read a part of the paper, write its point with the text gone, then compare the two.
     Nothing here is scored by the plugin. The reader judges the answer. -->
<script setup>
import {ref,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {ExternalLink} from 'lucide-vue-next'
import {readingParts,partOf,paragraphsOf,readingID,readingEntry,addTry,wordCount,RATINGS} from './reading.mjs'
import {uncited} from './academic.mjs'
import {dayKey} from './study.mjs'
const props=defineProps({bridge:Object,sections:Array,row:Object,title:String,options:Object,once:Boolean})
const emit=defineEmits(['cover','stop','done'])
const store=computed(()=>props.bridge.library.journal),pdf=props.bridge.library.key
const parts=readingParts(props.sections),chosen=ref(partOf(parts,props.row))
const part=computed(()=>parts[chosen.value])
const entryOf=p=>store.value.read('entries',readingID(pdf,p))
const at=ref(1),answer=ref(''),first=ref(''),rating=ref(''),entry=ref(null),failure=ref('')
const main=ref(),field=ref()
const steps=[[1,'Read'],[2,'Main point'],[3,'Compare']]
const shown=text=>props.options.hideCitations?uncited(text):text
const paragraphs=computed(()=>paragraphsOf(part.value.rows).map(p=>p.map(r=>shown(r.text)).join(' ')))
const nameOf=id=>RATINGS.find(([key])=>key===id)?.[1]
// Marks in the list of parts: the last judgement of each.
const marks=ref([])
const readMarks=()=>{marks.value=parts.map(p=>nameOf(entryOf(p)?.tries.at(-1)?.rating))}
const enough=computed(()=>wordCount(answer.value)>2)
const earlier=computed(()=>(entry.value?.tries||[]).slice(0,rating.value?-1:undefined).reverse())
const when=time=>new Date(time).toLocaleDateString('en',{year:'numeric',month:'short',day:'numeric'})

// An unfinished answer survives closing Zotero, like the rest of the practice.
let timer,dirty=false
function put(next){
  if(store.value.put('entries',next.id,next)){entry.value=next;failure.value='';return true}
  failure.value='Could not save your answer.'
  return false
}
function flush(){
  clearTimeout(timer)
  if(!dirty)return
  const {draft,...rest}=entry.value||readingEntry(pdf,props.title,part.value,null)
  if(answer.value.trim())dirty=!put({...rest,draft:{text:answer.value,...(at.value===3?{first:first.value}:{})},updated:Date.now()})
  else if(rest.tries.length)dirty=!put(rest)
  else{if(entry.value)store.value.put('entries',rest.id,null);entry.value=null;dirty=false}
}
function edited(e){answer.value=e.target.value;dirty=true;clearTimeout(timer);timer=setTimeout(flush,350)}
defineExpose({flush})

function load(){
  entry.value=entryOf(part.value)
  const draft=entry.value?.draft
  answer.value=draft?.text||'';first.value=draft?.first||'';rating.value=''
  at.value=draft?.first?3:draft?2:1
  readMarks();settle()
}
function choose(i){flush();chosen.value=i;load()}
function open(step){
  if(step===3){
    if(!enough.value)return
    first.value=answer.value;dirty=true
  }
  at.value=step
  flush();settle()
}
function again(){answer.value=first.value=rating.value='';at.value=1;settle()}
function judge(id){
  if(at.value!==3||rating.value===id)return
  clearTimeout(timer)
  // A changed judgement replaces the one just given.
  const base=entry.value||readingEntry(pdf,props.title,part.value,null)
  const next=addTry(rating.value?{...base,tries:base.tries.slice(0,-1)}:base,{first:first.value,answer:answer.value,rating:id})
  if(!put(next))return
  dirty=false
  if(!rating.value)props.bridge.study.count(dayKey(),{readings:1})
  rating.value=id
  readMarks()
  nextTick(()=>main.value?.focus({preventScroll:true}))
}
async function settle(){
  emit('stop')
  await nextTick()
  const el=at.value===2?field.value:main.value
  el?.focus({preventScroll:true})
  main.value?.closest('dialog')?.scrollTo(0,0)
}
function key(e){
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
  const typing=e.target.matches('textarea,select')
  if(at.value===3&&!typing&&RATINGS[Number(e.key)-1]){e.preventDefault();return judge(RATINGS[Number(e.key)-1][0])}
  if(e.key!=='Enter'||e.shiftKey||e.target.closest('button,select')||at.value===3&&typing)return
  e.preventDefault()
  if(at.value===1)open(2)
  else if(at.value===2)open(3)
  else if(rating.value)next()
}
// One part is a day's reading when it was started from Today.
const last=computed(()=>props.once||chosen.value===parts.length-1)
function next(){last.value?emit('done'):choose(chosen.value+1)}
// While the answer is written, nothing of the paper may show, not even beside the window.
watch(at,step=>emit('cover',step===2),{immediate:true})
onMounted(load)
onBeforeUnmount(()=>{flush();emit('cover',false)})
</script>
<template>
<section ref="main" class="loop reading" :class="{comparing:at===3}" tabindex="-1" @keydown="key">
  <ol class="loop-steps">
    <li v-for="[n,name] in steps" :key="n"><button :aria-current="at===n?'step':null" :class="{selected:at===n}" :disabled="at===3?n<3:n===3&&!enough" @click="n!==at&&open(n)"><i>{{n}}</i>{{name}}</button></li>
  </ol>
  <p v-if="failure" class="error" role="alert">{{failure}}</p>

  <template v-if="at===1">
    <div class="reading-part">
      <select v-if="parts.length>1" aria-label="Part of the paper" :value="chosen" @change="choose(Number($event.target.value))">
        <option v-for="(p,i) in parts" :key="i" :value="i">{{p.name}}{{marks[i]?' · '+marks[i]:''}}</option>
      </select><b v-else>{{part.name}}</b>
      <small>{{part.words}} words, about {{part.minutes}} min</small>
    </div>
    <p class="loop-hint">Read it once for the main point. Then the text goes away, and you write the point from memory.</p>
    <div class="reading-text"><p v-for="(text,i) in paragraphs" :key="i">{{text}}</p></div>
    <div class="loop-actions reading-go"><button id="reading-hide" class="primary" @click="open(2)">Hide the text<small>Enter</small></button></div>
  </template>

  <template v-else-if="at===2">
    <h2>What was the main point?</h2>
    <p class="loop-hint">{{part.name}}. Write one or two sentences in your own words.</p>
    <textarea id="reading-answer" ref="field" class="loop-draft" :value="answer" rows="5" aria-label="The main point" placeholder="The authors say that…" @input="edited"></textarea>
    <div class="loop-actions"><button @click="open(1)">Read it again</button><button id="reading-compare" class="primary" :disabled="!enough" @click="open(3)">Compare<small>Enter</small></button></div>
  </template>

  <div v-else class="reading-compare">
    <div class="reading-mine">
      <div class="reading-answer">
        <h2>Your answer</h2>
        <p class="loop-hint">{{rating?'Saved.':'Correct it here if you missed something.'}}</p>
        <textarea class="loop-draft" :value="answer" rows="5" :readonly="!!rating" aria-label="Your answer" @input="edited"></textarea>
      </div>
      <div class="reading-judge">
        <h3 id="reading-question">Did you get the main point?</h3>
        <p class="loop-hint">Judge what you remembered before you corrected it. Compare the idea, not the wording.</p>
        <div class="reading-ratings" role="group" aria-labelledby="reading-question"><button v-for="([id,name],i) in RATINGS" :key="id" :class="{selected:rating===id}" :aria-pressed="rating===id" @click="judge(id)">{{name}}<small>{{i+1}}</small></button></div>
        <div v-if="rating" class="loop-actions"><button @click="again">Try again</button><button id="reading-next" class="primary" @click="next">{{last?'Done':'Next part'}}<small>Enter</small></button></div>
        <div v-if="earlier.length" class="loop-uses"><small>Your earlier answers</small><p v-for="t in earlier" :key="t.at">{{t.answer}}<small>{{when(t.at)}} · {{nameOf(t.rating)}}</small></p></div>
      </div>
    </div>
    <div class="reading-paper">
      <div class="reading-source"><b>{{part.name}}</b><button v-if="Number.isInteger(part.rows[0].page)" class="loop-link" title="Open the PDF at this page" @click="bridge.library.source(pdf,part.rows[0].page)">PDF<ExternalLink/></button></div>
      <div class="reading-text"><p v-for="(text,i) in paragraphs" :key="i">{{text}}</p></div>
    </div>
  </div>
</section>
</template>
