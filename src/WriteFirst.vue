<!-- Write first, then see how authors do it: choose what to say, write it, compare with sentences from your papers, rewrite.
     Nothing from the papers shows before your own sentence is there. -->
<script setup>
import {ref,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {Volume2,Check} from 'lucide-vue-next'
import {PURPOSES,authorsOn,patternID,patternEntry,addUse,usedPieces,copied,comesBack} from './patterns.mjs'
import {sourceID} from './learning.mjs'
import {dayKey} from './study.mjs'
const props=defineProps({bridge:Object,rows:Array})
const emit=defineEmits(['speak','stop','saved','done'])
const DRAFT='write-first',PAPERS=5,MOST_READ=15
const lib=props.bridge.library,store=lib.journal
const prior=store.read('drafts',DRAFT)
const category=ref(prior?.category||''),own=ref(prior?.own||''),text=ref(prior?.text||''),picked=ref(prior?.picked||'')
const at=ref(prior?.at||1),failure=ref(''),saved=ref('')
const main=ref(),field=ref()
const steps=[[1,'What to say'],[2,'Your words'],[3,'Compare']]
const purpose=computed(()=>PURPOSES.find(([name])=>name===category.value)?.[1])
const enough=t=>t.trim().split(/\s+/).length>2
const reachable=n=>n===1||!!category.value&&(n===2||enough(own.value))

// Drafts survive closing Zotero, like the rest of the practice.
let timer,dirty=false
function flush(){
  clearTimeout(timer)
  if(!dirty)return
  const value=own.value.trim()&&!saved.value?{category:category.value,own:own.value,text:text.value,picked:picked.value,at:at.value,updated:Date.now()}:null
  if(store.put('drafts',DRAFT,value))dirty=false
  else failure.value='Could not save your draft.'
}
watch([own,text,picked,at],()=>{dirty=true;clearTimeout(timer);timer=setTimeout(flush,350)})
defineExpose({flush})

// The papers are read while you write: this one, the practice queue, then its collections, until five papers have an example.
const found=ref([]),reading=ref(false),read=ref(0)
let turn=0
const examples=computed(()=>authorsOn(found.value,category.value,!reading.value,PAPERS))
const papers=computed(()=>new Set(examples.value.map(r=>r.pdf)).size)
async function gather(){
  const id=++turn,here=lib.metadata(lib.key)||{}
  found.value=props.rows.map(r=>r.pdf===lib.key?{...r,...here}:r)
  reading.value=true;read.value=1
  try{
    for(const key of (await lib.nearby?.()||[]).slice(0,MOST_READ)){
      if(id!==turn||papers.value>=PAPERS)break
      try{
        const meta=lib.metadata(key),paper=meta&&await lib.example(key)
        if(id!==turn)return
        if(!paper)continue
        const rows=window.parsePaper(paper.text,paper.blocks,true).flatMap(s=>s.rows)
        found.value=[...found.value,...rows.map(r=>({...r,...meta,id:sourceID(key,r)}))]
        read.value++
      }catch{}  // a paper without readable text has no example
    }
  }catch{failure.value='Could not look into your other papers.'}
  finally{if(id===turn)reading.value=false}
}
function choose(name){
  if(category.value!==name){category.value=name;picked.value='';gather()}
  go(2)
}
function go(n){
  if(!reachable(n))return
  emit('stop')
  if(n===3&&!text.value.trim())text.value=own.value
  at.value=n
  settle()
}
async function settle(){
  await nextTick()
  ;(at.value===1||saved.value?main:field).value?.focus()
}
const model=computed(()=>examples.value.find(r=>r.id===picked.value))
const used=computed(()=>model.value?usedPieces(model.value.pattern,text.value):[])
const isCopy=computed(()=>examples.value.some(r=>copied(r.text,text.value)))
const savable=computed(()=>!!model.value&&enough(text.value)&&!isCopy.value)
const split=r=>{const i=r.text.indexOf(r.phrase);return [r.text.slice(0,i),r.phrase,r.text.slice(i+r.phrase.length)]}
const from=r=>[[r.author,r.year].filter(Boolean).join(' '),r.title].filter(Boolean).join(' · ')
const status=computed(()=>saved.value?saved.value+'.':isCopy.value?'This is an author\'s sentence. Use your own ideas.':!model.value?'Choose the sentence whose pattern fits what you want to say.':
  text.value.trim()===own.value.trim()?'Now change your sentence to use this pattern.':'Only the pattern words are checked. Grammar and meaning are up to you.')
function save(){
  if(!savable.value||saved.value)return
  const r=model.value,old=store.read('entries',patternID(r.id))
  const base=old||patternEntry(r,r.keep,null),next=addUse(base,text.value,false,Date.now(),own.value)
  if(next!==old&&!store.put('entries',next.id,next)){failure.value='Could not save your sentence.';return}
  if(next!==base)props.bridge.study.count(dayKey(),{imitation:1,written:1})
  saved.value='Saved. This pattern comes back '+comesBack(next)
  dirty=true;flush();emit('saved');settle()
}
function another(){
  saved.value=own.value=text.value=picked.value=category.value=''
  go(1)
}
function key(e){
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.key!=='Enter'||e.target.closest('button,input'))return
  e.preventDefault()
  if(at.value===2)go(3)
  else if(saved.value)emit('done')
  else if(at.value===3)save()
}
onMounted(()=>{if(category.value)gather();settle()})
onBeforeUnmount(()=>{turn++;flush()})
</script>
<template>
<section ref="main" class="loop" tabindex="-1" @keydown="key">
  <ol class="loop-steps">
    <li v-for="[n,name] in steps" :key="n"><button :aria-current="at===n?'step':null" :class="{selected:at===n}" :disabled="!reachable(n)||!!saved" @click="go(n)"><i>{{n}}</i>{{name}}</button></li>
  </ol>
  <p v-if="failure" class="error" role="alert">{{failure}}</p>

  <template v-if="at===1">
    <h2>What do you want to say?</h2>
    <p class="loop-hint">Choose something your own paper, email or talk needs now.</p>
    <div class="purposes"><button v-for="[name,plain] in PURPOSES" :key="name" :class="{selected:name===category}" @click="choose(name)"><b>{{plain}}</b><small>{{name}}</small></button></div>
  </template>

  <template v-else-if="at===2">
    <h2>{{purpose}}</h2>
    <p class="loop-hint">Write one sentence about your own work, as well as you can. Then you see how authors do it.</p>
    <textarea id="first-own" ref="field" v-model="own" class="loop-draft" rows="3" placeholder="Your sentence, in your own words" aria-label="Your sentence" @input="text=''"></textarea>
    <div class="loop-actions"><button id="first-compare" class="primary" :disabled="!enough(own)" @click="go(3)">See how authors say it<small>Enter</small></button></div>
  </template>

  <template v-else>
    <h2>{{purpose}}</h2>
    <p class="loop-hint" role="status">{{reading?'Reading your papers… '+read+(read===1?' paper':' papers')+' so far.':examples.length?examples.length+(examples.length===1?' sentence':' sentences')+' from '+papers+(papers===1?' paper.':' papers.')+(papers<3?' Add papers to the practice queue to see more authors.':''):''}}</p>
    <p v-if="!examples.length&&!reading" class="first-none">No sentence like this was found in {{read}} {{read===1?'paper':'papers'}}. Your sentence is kept here. Add papers to the practice queue, or put this paper in a collection with others, and come back.</p>
    <div class="authors" role="radiogroup" aria-label="Sentences from your papers">
      <label v-for="r in examples" :key="r.id" :class="{selected:r.id===picked}"><input v-model="picked" type="radio" name="author" :value="r.id" :disabled="!!saved" @change="field?.focus()">
        <span class="author-text">{{split(r)[0]}}<b>{{split(r)[1]}}</b>{{split(r)[2]}}</span><small>{{from(r)}}</small></label>
    </div>
    <template v-if="examples.length">
      <div class="loop-pattern first-own"><small>Your first version</small><p>{{own}}</p><template v-if="model"><small>Pattern</small><p>{{model.pattern}}</p></template></div>
      <textarea id="first-text" ref="field" v-model="text" class="loop-draft" rows="3" :readonly="!!saved" aria-label="Your sentence, rewritten"></textarea>
      <p v-if="model&&text.trim()" class="loop-used"><span v-for="(p,i) in used" :key="i" :class="{used:p.used}"><Check v-if="p.used"/>{{p.text}}</span></p>
      <p class="loop-hint" role="status">{{status}}</p>
      <div v-if="!saved" class="loop-actions"><button id="first-save" class="primary" :disabled="!savable" @click="save">Save<small>Enter</small></button></div>
      <div v-else class="loop-actions"><button @click="emit('speak',text)"><Volume2/>Hear it</button><button @click="another">Say something else</button><button class="primary" @click="emit('done')">Done<small>Enter</small></button></div>
    </template>
  </template>
</section>
</template>
