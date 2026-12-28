<!-- Word notebook (生词本). Two sources feed it: words mistyped a set number of times
     while practicing, and words or collocations highlighted in one Zotero color. -->
<script setup>
import {ref,computed,watch,nextTick} from 'vue'
import {X,Volume2,Check,Undo2,EyeOff,ExternalLink,Search,Keyboard,Highlighter,Settings2,Copy,GraduationCap,BookA,MessageSquareText,RefreshCw,Mic} from 'lucide-vue-next'
import {resolveWordLookup} from './dictionary.mjs'
import {buildNotebook,view,isDue,markTerm,toTSV,relativeDue,GREY,HIGHLIGHT_COLORS} from './notebook.mjs'
import {aggregate} from './academic.mjs'
const props=defineProps({library:Object,options:Object,example:Function,copy:Function})
const emit=defineEmits(['practice','speak','pause','focus','flash','settings'])
const panel=ref(),listEl=ref(),entries=ref([]),loading=ref(false),problem=ref(''),now=ref(Date.now())
const source=ref('all'),status=ref('active'),query=ref(''),sort=ref('recent'),paperOnly=ref(false)
const selectedKey=ref(''),defs=ref({}),contexts=ref({}),limit=ref(80)
const threshold=computed(()=>props.options.notebookThreshold||3)
const color=computed(()=>props.options.notebookColor||GREY)
const colorName=computed(()=>(HIGHLIGHT_COLORS.find(c=>c[0]===color.value)?.[1]||'Highlight').toLowerCase())
const list=computed(()=>view(entries.value,{source:source.value,status:status.value,query:query.value,sort:sort.value,paper:paperOnly.value?props.library?.key:''}))
const shown=computed(()=>list.value.slice(0,limit.value))
const selected=computed(()=>list.value.find(e=>e.key===selectedKey.value)||null)
const active=computed(()=>entries.value.filter(e=>e.status==='active'))
const due=computed(()=>active.value.filter(e=>isDue(e,now.value)))
const counts=computed(()=>({
  all:entries.value.filter(e=>e.status===status.value).length,
  typing:entries.value.filter(e=>e.status===status.value&&e.errors>0).length,
  spoken:entries.value.filter(e=>e.status===status.value&&e.missed>0).length,
  highlight:entries.value.filter(e=>e.status===status.value&&e.marks>0).length,
  phrase:entries.value.filter(e=>e.status===status.value&&e.kind==='phrase').length,
  active:active.value.length,
  mastered:entries.value.filter(e=>e.status==='mastered').length,
  ignored:entries.value.filter(e=>e.status==='ignored').length,
  pending:entries.value.filter(e=>e.status==='pending').length
}))
let generation=0
async function load(){
  const lib=props.library
  if(!lib)return
  const id=++generation
  loading.value=true;problem.value=''
  const typed=aggregate(lib.vocabulary(),lib.state)
  let marks=[]
  try{marks=await lib.markedWords(color.value)}
  catch{problem.value='Could not read Zotero highlights. Mistyped words are still shown.'}
  if(id!==generation)return
  entries.value=buildNotebook({typed,marks,threshold:threshold.value,state:lib.state})
  loading.value=false
  now.value=Date.now()
  if(!list.value.some(e=>e.key===selectedKey.value))selectedKey.value=list.value[0]?.key||''
}
// mode 'paper' shows only this paper's words. 'review' starts its due words right away.
async function open(mode){
  emit('pause')
  query.value='';limit.value=80
  if(mode){source.value='all';status.value='active';paperOnly.value=true}
  panel.value.showModal()
  await load()
  if(mode==='review'&&panel.value?.open)practice(list.value.filter(e=>isDue(e,now.value)),true)
}
watch([threshold,color],()=>{if(panel.value?.open)load()})
watch(list,l=>{if(!l.some(e=>e.key===selectedKey.value))selectedKey.value=l[0]?.key||''})
watch(selectedKey,()=>{const e=selected.value;if(e){define(e);findContexts(e)}})
watch(shown,l=>l.slice(0,40).forEach(define))
async function define(e){
  if(defs.value[e.key])return
  const words=e.kind==='phrase'?e.key.split(' '):[e.key]
  const parts=await Promise.all(words.map(async w=>({word:w,data:(await resolveWordLookup(w)).data})))
  if(e.kind==='word'){
    const d=parts[0].data
    defs.value[e.key]=d?{phonetic:d[0],zh:d[1],en:d[2],lemma:d[3],short:firstGloss(d[1])}:{missing:true,short:''}
  }else{
    const glossed=parts.filter(p=>p.data&&p.word.length>3)
    // Word-by-word glosses can mislead for idioms, so the list shows none for phrases.
    defs.value[e.key]={parts:glossed.map(p=>({word:p.word,gloss:firstGloss(p.data[1])})),short:''}
  }
}
const firstGloss=zh=>(zh||'').split('\n')[0].replace(/^[a-z]+\.\s*/i,'').split(/[,;，；]/)[0].trim()
async function findContexts(e){
  for(const s of e.sources){
    const id=s.annotation||s.pdf+s.id
    if(contexts.value[id]!==undefined)continue
    contexts.value[id]=null
    try{contexts.value[id]=await props.example(s)||''}catch{contexts.value[id]=''}
    if(contexts.value[id]&&!e.example)e.example=contexts.value[id]
  }
}
const ctx=s=>contexts.value[s.annotation||s.pdf+s.id]
// One card per paper: prefer the highlight, which carries the page and annotation.
const sourceCards=computed(()=>{
  const e=selected.value
  if(!e)return []
  const seen=new Map()
  for(const s of e.sources){
    const old=seen.get(s.pdf)
    if(!old)seen.set(s.pdf,{...s,typed:s.type==='typing',marked:s.type==='highlight'})
    else{
      if(s.type==='highlight'&&!old.marked)Object.assign(old,s)
      old.typed||=s.type==='typing';old.marked||=s.type==='highlight'
    }
  }
  return [...seen.values()]
})
function setStatus(e,next){
  const lib=props.library,adding=e.status==='pending'&&next==='active'
  // A word added by hand stays in the notebook whatever its counts (saved).
  lib.rate(e.key,next,next==='active'?{...e.state,due:Date.now()}:e.state,adding?{saved:true}:undefined)
  e.status=next
  if(adding)e.saved=e.qualifies=true
  if(next==='active')e.state={...e.state,due:Date.now()}
  emit('flash',adding?'Added to the notebook':next==='mastered'?'Marked as mastered':next==='ignored'?'Hidden from the notebook':'Moved back to learning')
}
function practice(items,scheduled=false){
  if(!items.length)return
  panel.value.close()
  emit('practice',items.map(e=>({...e,example:e.example||ctx(e.sources[0])||''})),scheduled)
}
async function exportList(){
  await Promise.all(list.value.map(define))
  const text=toTSV(list.value,e=>{const d=defs.value[e.key];return d?.zh?.replace(/\n/g,'; ')||d?.short||''})
  try{await props.copy(text);emit('flash','Copied '+list.value.length+' words for Anki or a spreadsheet')}
  catch{emit('flash','Could not copy the list')}
}
// A word is read aloud when the reader opens it. Passing over words quickly with the arrow keys stays silent.
let reading
function pick(e){
  if(e.key===selectedKey.value)return
  clearTimeout(reading)
  selectedKey.value=e.key
  if(props.options.wordSound)reading=setTimeout(()=>{if(panel.value?.open&&selectedKey.value===e.key)emit('speak',e.text)},250)
}
function move(step){
  const i=list.value.findIndex(e=>e.key===selectedKey.value)
  const next=list.value[Math.max(0,Math.min(list.value.length-1,i+step))]
  if(!next)return
  pick(next)
  if(list.value.indexOf(next)>=limit.value)limit.value+=80
  nextTick(()=>listEl.value?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'}))
}
function keys(ev){
  if(ev.target.closest('input,select,textarea'))return
  if(ev.key==='ArrowDown'||ev.key==='j'){ev.preventDefault();move(1)}
  else if(ev.key==='ArrowUp'||ev.key==='k'){ev.preventDefault();move(-1)}
  else if(ev.key==='p'&&selected.value)emit('speak',selected.value.text)
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s')
const pageOf=s=>s.label||(Number.isInteger(s.page)?s.page+1:'')
defineExpose({open})
</script>
<template>
<dialog ref="panel" class="notebook" aria-label="Word notebook" @close="generation++;emit('focus')" @keydown="keys">
  <header class="nb-head">
    <div class="nb-title">
      <span class="nb-mark"><BookA/></span>
      <div><h2>Word notebook</h2>
        <small>{{plural(counts.active,'word')}} learning · {{counts.mastered}} mastered<template v-if="loading"> · Reading Zotero…</template></small>
      </div>
    </div>
    <div class="nb-actions">
      <button class="primary" id="notebook-review" :disabled="!due.length" @click="practice(due,true)"><GraduationCap/>Review {{due.length}} due</button>
      <button title="Copy the list for Anki or a spreadsheet (tab-separated)" :disabled="!list.length" @click="exportList"><Copy/></button>
      <button title="Word settings" @click="emit('settings')"><Settings2/></button>
      <button title="Close notebook" @click="panel.close()"><X/></button>
    </div>
  </header>
  <div class="nb-filters">
    <div class="nb-seg" role="tablist" aria-label="Source">
      <button v-for="[k,label] in [['all','All'],['highlight','Highlighted'],['typing','Mistyped'],['spoken','Misspoken'],['phrase','Collocations']]" :key="k" role="tab" :aria-selected="source===k" :class="{selected:source===k}" @click="source=k">
        <Keyboard v-if="k==='typing'"/><Mic v-else-if="k==='spoken'"/><i v-else-if="k==='highlight'" class="nb-dot" :style="{backgroundColor:color}"></i>{{label}}<b>{{counts[k]}}</b>
      </button>
    </div>
    <label class="nb-search"><Search/><input type="search" v-model="query" placeholder="Search words" aria-label="Search words"></label>
    <select v-model="sort" aria-label="Sort"><option value="recent">Newest first</option><option value="due">Due first</option><option value="errors">Most mistakes</option><option value="alpha">A to Z</option></select>
    <select v-model="status" aria-label="Status"><option value="active">Learning · {{counts.active}}</option><option value="mastered">Mastered · {{counts.mastered}}</option><option value="ignored">Hidden · {{counts.ignored}}</option><option value="pending">Not added yet · {{counts.pending}}</option></select>
    <label class="nb-check"><input type="checkbox" v-model="paperOnly">This paper</label>
  </div>
  <p v-if="problem" class="error nb-problem" role="alert">{{problem}}</p>
  <p v-if="status==='pending'" class="nb-hint">Words with fewer than {{threshold}} separate mistakes. They join by themselves when they reach {{threshold}}, or add one now.</p>
  <div class="nb-body">
    <div ref="listEl" class="nb-list" role="listbox" aria-label="Words" tabindex="0">
      <button v-for="e in shown" :key="e.key" role="option" :aria-selected="e.key===selectedKey" class="nb-row" @click="pick(e)">
        <span class="nb-word">{{e.text}}</span>
        <span class="nb-gloss" lang="zh">{{e.kind==='phrase'?'Collocation':defs[e.key]?.short}}</span>
        <span class="nb-tags">
          <i v-if="e.marks" class="nb-dot" :style="{backgroundColor:color}" :title="'Highlighted '+plural(e.marks,'time')"></i>
          <em v-if="e.errors" :title="'Mistyped on '+plural(e.errors,'occasion')"><Keyboard/>{{e.errors}}</em>
          <em v-if="e.missed" class="spoken" :title="'Not heard on '+plural(e.missed,'occasion')+' when you spoke it'"><Mic/>{{e.missed}}</em>
          <i v-if="status==='active'&&isDue(e,now)" class="nb-due" title="Due for review"></i>
        </span>
      </button>
      <button v-if="limit<list.length" class="nb-more" @click="limit+=80">Show {{Math.min(80,list.length-limit)}} more</button>
      <div v-if="!list.length&&!loading" class="nb-empty">
        <template v-if="query||paperOnly||source!=='all'||status!=='active'"><b>No words match.</b><span>Clear the search or choose another filter.</span></template>
        <template v-else>
          <b>Your notebook is empty</b>
          <span><Keyboard/>A word you mistype on {{threshold}} different occasions while typing is added.</span>
          <span><Mic/>A word Speak does not hear on {{threshold}} different occasions is added as misspoken.</span>
          <span><i class="nb-dot" :style="{backgroundColor:color}"></i>Highlight a word or collocation in {{colorName}} in the Zotero reader to add it.</span>
        </template>
      </div>
    </div>
    <article v-if="selected" class="nb-detail" :key="selected.key">
      <div class="nb-headword">
        <h3>{{selected.text}}</h3>
        <button title="Pronounce (P)" @click="emit('speak',selected.text)"><Volume2/></button>
      </div>
      <div class="nb-meta">
        <span v-if="defs[selected.key]?.phonetic" class="nb-phon">/{{defs[selected.key].phonetic}}/</span>
        <span v-if="defs[selected.key]?.lemma">from <b>{{defs[selected.key].lemma}}</b></span>
        <span v-if="selected.kind==='phrase'" class="nb-chip">Collocation</span>
        <span v-if="selected.errors" class="nb-chip warn"><Keyboard/>Mistyped {{plural(selected.errors,'time')}}</span>
        <span v-else-if="selected.status==='pending'&&selected.keys&&!selected.missed" class="nb-chip">{{plural(selected.keys,'wrong key')}}, counted the old way</span>
        <span v-if="selected.missed" class="nb-chip spoken"><Mic/>Not heard {{plural(selected.missed,'time')}} when spoken</span>
        <span v-if="selected.saved&&!selected.errors&&!selected.missed&&!selected.marks" class="nb-chip">Added by you</span>
        <span v-if="selected.marks" class="nb-chip"><i class="nb-dot" :style="{backgroundColor:color}"></i>Highlighted{{selected.papers>1?' in '+selected.papers+' papers':''}}</span>
      </div>
      <section class="nb-def">
        <template v-if="defs[selected.key]?.zh">
          <p lang="zh" class="zh">{{defs[selected.key].zh}}</p>
          <p class="en">{{defs[selected.key].en}}</p>
        </template>
        <template v-else-if="defs[selected.key]?.parts?.length">
          <p class="en">The offline dictionary has no entry for this collocation. Read it in context below. Word by word, which can differ from the phrase meaning:</p>
          <p v-for="p in defs[selected.key].parts" :key="p.word" class="zh" lang="zh"><b>{{p.word}}</b> {{p.gloss}}</p>
        </template>
        <p v-else class="en">No offline dictionary entry. Use the context below or right-click the word in your paper to translate it.</p>
      </section>
      <blockquote v-if="selected.comment" class="nb-note"><MessageSquareText/><span>{{selected.comment}}</span></blockquote>
      <h4>In context</h4>
      <div v-for="s in sourceCards" :key="s.pdf" class="nb-context">
        <p v-if="ctx(s)" class="nb-sentence"><template v-for="(part,i) in markTerm(ctx(s),selected.text)" :key="i"><mark v-if="part.hit">{{part.text}}</mark><template v-else>{{part.text}}</template></template></p>
        <p v-else-if="ctx(s)===null" class="nb-sentence muted">Finding the sentence…</p>
        <p v-else-if="s.text" class="nb-sentence muted">“{{s.text}}”</p>
        <p v-else class="nb-sentence muted">The sentence is not available. The document may have changed since you practiced it.</p>
        <footer>
          <span class="nb-src"><Keyboard v-if="s.typed&&selected.errors"/><Mic v-if="s.typed&&selected.missed"/><i v-if="s.marked" class="nb-dot" :style="{backgroundColor:s.color||color}"></i><span class="nb-paper" :title="s.title">{{s.title}}</span><span v-if="pageOf(s)" class="nb-page">· p. {{pageOf(s)}}</span></span>
          <button @click="library.source(s.pdf,s.page,s.annotation)">Open document<ExternalLink/></button>
        </footer>
      </div>
      <footer class="nb-foot">
        <small><RefreshCw/>{{selected.status==='active'?relativeDue(selected.state?.due,now):selected.status==='mastered'?'Mastered':selected.status==='pending'?'Not in the notebook yet':'Hidden'}} · {{plural(selected.state?.reviews||0,'review')}}</small>
        <span>
          <button @click="practice([selected])">Practice</button>
          <button v-if="selected.status==='active'" @click="setStatus(selected,'mastered')"><Check/>Mastered</button>
          <button v-else-if="selected.status==='pending'" class="primary" @click="setStatus(selected,'active')"><BookA/>Add to notebook</button>
          <button v-else @click="setStatus(selected,'active')"><Undo2/>Learn again</button>
          <button v-if="selected.status!=='ignored'" title="Hide this word. Zotero highlights stay unchanged." @click="setStatus(selected,'ignored')"><EyeOff/>Hide</button>
        </span>
      </footer>
    </article>
    <div v-else class="nb-detail nb-placeholder"><BookA/><span>Select a word to see its meaning and the sentences you met it in.</span></div>
  </div>
</dialog>
</template>
