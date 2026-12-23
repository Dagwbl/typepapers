<!-- Write first, then see how authors do it: choose what to say, write it, compare with sentences from your papers, rewrite.
     Nothing from the papers shows before your own sentence is there. -->
<script setup>
import {ref,shallowRef,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {Volume2,Check} from 'lucide-vue-next'
import {PURPOSES,GENERAL,OWN,ownEntry,examplesIn,authorsOn,patternID,patternEntry,addUse,usedPieces,copied,comesBack} from './patterns.mjs'
import {sourceID} from './learning.mjs'
import {dayKey} from './study.mjs'
import GrammarCheck from './GrammarCheck.vue'
import {checker,checkedHint} from './checker.js'
const props=defineProps({bridge:Object,rows:Array})
const emit=defineEmits(['speak','stop','saved','done'])
const DRAFT='write-first',PAPERS=5,MOST_READ=15
const lib=props.bridge.library,store=lib.journal
const prior=store.read('drafts',DRAFT)
const category=ref(prior?.category||''),own=ref(prior?.own||''),text=ref(prior?.text||''),picked=ref(prior?.picked||'')
const at=ref(prior?.at||1),failure=ref(''),saved=ref('')
const main=ref(),field=ref(),grammar=ref()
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

// The papers are read from the start, so each purpose can show whether it has examples: this paper, the practice queue, then its collections.
const found=shallowRef([]),reading=ref(false),read=ref(0)
let turn=0
const byPurpose=computed(()=>Object.fromEntries(PURPOSES.map(([name])=>[name,authorsOn(found.value,name,!reading.value,PAPERS)])))
const examples=computed(()=>byPurpose.value[category.value]||[])
const papers=computed(()=>new Set(examples.value.map(r=>r.pdf)).size)
const many=(n,word)=>n+' '+word+(n===1?'':'s')
const offer=name=>byPurpose.value[name].length?many(byPurpose.value[name].length,'example')+' from your papers':reading.value?'Looking in your papers…':'General patterns only'
async function gather(){
  const id=++turn,here=lib.metadata(lib.key)||{}
  found.value=examplesIn(props.rows.map(r=>r.pdf===lib.key?{...r,...here}:r))
  reading.value=true;read.value=1
  try{
    for(const key of (await lib.nearby?.()||[]).slice(0,MOST_READ)){
      try{
        const meta=lib.metadata(key),paper=meta&&await lib.example(key)
        if(id!==turn)return
        if(!paper)continue
        const rows=window.parsePaper(paper.text,paper.blocks,true).flatMap(s=>s.rows)
        found.value=[...found.value,...examplesIn(rows.map(r=>({...r,...meta,id:sourceID(key,r)})))]
        read.value++
      }catch{}  // a paper without readable text has no example
    }
  }catch{failure.value='Could not look into your other papers.'}
  finally{if(id===turn)reading.value=false}
}
// Each purpose keeps its own words while you look around.
const words={}
function choose(name){
  if(category.value!==name){
    words[category.value]=[own.value,text.value]
    category.value=name;picked.value=''
    ;[own.value,text.value]=words[name]||['','']
  }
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
const changed=computed(()=>text.value.trim()!==own.value.trim())
const isCopy=computed(()=>examples.value.some(r=>copied(r.text,text.value)))
const savable=computed(()=>enough(text.value)&&!isCopy.value)
const split=r=>{const i=r.text.indexOf(r.phrase);return [r.text.slice(0,i),r.phrase,r.text.slice(i+r.phrase.length)]}
const from=r=>[[r.author,r.year].filter(Boolean).join(' '),r.title].filter(Boolean).join(' · ')
const status=computed(()=>saved.value?saved.value+'.':isCopy.value?'This is an author\'s sentence. Use your own ideas.':!examples.value.length?checkedHint.value:!model.value?'Choose a sentence to see its pattern, or improve yours in your own way.':
  !changed.value?'Now change your sentence to use this pattern.':'The pattern words are checked. '+checkedHint.value)
// The grammar check answers with the sentence to save, at once when it is off or finds nothing.
function save(){if(savable.value&&!saved.value)grammar.value.run()}
function commit(final){
  text.value=final
  // A pattern comes back for review only when the sentence really uses it.
  const r=used.value.some(p=>p.used)?model.value:null,old=store.read('entries',r?patternID(r.id):OWN)
  const base=old||(r?patternEntry(r,r.keep,null):ownEntry()),next=addUse(base,text.value,false,Date.now(),own.value)
  if(next!==old&&!store.put('entries',next.id,next)){failure.value='Could not save your sentence.';return}
  if(next!==base)props.bridge.study.count(dayKey(),{written:1,...(r?{imitation:1}:{})})
  saved.value=r?'Saved. This pattern comes back '+comesBack(next):'Saved'
  delete words[category.value]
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
  // A second Enter from the page before must not save the first version unseen.
  else if(at.value===3&&(changed.value||model.value||!examples.value.length&&!reading.value))save()
}
onMounted(()=>{gather();settle()})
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
    <div class="purposes"><button v-for="[name,plain] in PURPOSES" :key="name" :class="{selected:name===category,empty:!byPurpose[name].length}" :title="name" @click="choose(name)"><b>{{plain}}</b><small>{{offer(name)}}</small></button></div>
  </template>

  <template v-else-if="at===2">
    <h2>{{purpose}}</h2>
    <p class="loop-hint">Write one sentence about your own work, as well as you can. {{examples.length||reading?'Then you see how authors do it.':'Your papers have no example of this yet, so then you see two general patterns.'}}</p>
    <textarea id="first-own" ref="field" v-model="own" class="loop-draft" rows="3" placeholder="Your sentence, in your own words" aria-label="Your sentence" @input="text=''"></textarea>
    <div class="loop-actions"><button id="first-compare" class="primary" :disabled="!enough(own)" @click="go(3)">{{examples.length||reading?'See how authors say it':'See the patterns'}}<small>Enter</small></button></div>
  </template>

  <template v-else>
    <h2>{{purpose}}</h2>
    <p class="loop-hint" role="status">{{reading?'Reading your papers… '+read+(read===1?' paper':' papers')+' so far.':examples.length?examples.length+(examples.length===1?' sentence':' sentences')+' from '+papers+(papers===1?' paper.':' papers.')+(papers<3?' Put this paper in a Zotero collection with others to see more authors.':''):''}}</p>
    <template v-if="!examples.length&&!reading">
      <p class="first-none">Your papers have no example of this yet. These are general patterns, not from your papers. For real examples, put this paper in a Zotero collection with others.</p>
      <div class="loop-pattern first-general"><p v-for="t in GENERAL[category]" :key="t">{{t}}</p></div>
    </template>
    <div class="authors" role="radiogroup" aria-label="Sentences from your papers">
      <label v-for="r in examples" :key="r.id" :class="{selected:r.id===picked}"><input v-model="picked" type="radio" name="author" :value="r.id" :disabled="!!saved" @change="field?.focus()">
        <span class="author-text">{{split(r)[0]}}<b>{{split(r)[1]}}</b>{{split(r)[2]}}</span><small>{{from(r)}}</small></label>
    </div>
      <div v-if="changed||model" class="loop-pattern first-own"><template v-if="changed"><small>Your first version</small><p>{{own}}</p></template><template v-if="model"><small>Pattern</small><p>{{model.pattern}}</p></template></div>
      <textarea id="first-text" ref="field" v-model="text" class="loop-draft" rows="2" :readonly="!!saved" aria-label="Your sentence, rewritten"></textarea>
      <p v-if="model&&text.trim()" class="loop-used"><span v-for="(p,i) in used" :key="i" :class="{used:p.used}"><Check v-if="p.used"/>{{p.text}}</span></p>
      <p v-if="!grammar?.found" class="loop-hint" role="status">{{status}}</p>
      <GrammarCheck v-if="!saved" ref="grammar" :text="text" @done="commit"/>
      <div v-if="!saved&&!grammar?.found" class="loop-actions"><button id="first-save" class="primary" :disabled="!savable||checker.busy" @click="save">{{checker.busy?'Checking…':'Save'}}<small>Enter</small></button></div>
      <div v-else-if="saved" class="loop-actions"><button @click="emit('speak',text)"><Volume2/>Hear it</button><button @click="another">Say something else</button><button class="primary" @click="emit('done')">Done<small>Enter</small></button></div>
  </template>
</section>
</template>
