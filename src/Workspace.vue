<script setup>
import {ref,computed,shallowRef,watch,nextTick,onBeforeUnmount} from 'vue'
import {CalendarCheck,BookMarked,Layers,SpellCheck,X,Star,ExternalLink,Presentation} from 'lucide-vue-next'
import DeckPractice from './DeckPractice.vue'
import PatternLoop from './PatternLoop.vue'
import WriteFirst from './WriteFirst.vue'
import {OWN,isPattern,duePatterns,patternDue,comesBack} from './patterns.mjs'
import ReadingCheck from './ReadingCheck.vue'
import TodayPlan from './TodayPlan.vue'
import {planFor,patternToUse,weekSentences} from './today.mjs'
import TalkPractice from './TalkPractice.vue'
import {isTalk} from './talks.mjs'
import {flow,wordFlow,dailyWords,due,patternGroups,sourceID} from './learning.mjs'
import {dayKey,extractPattern} from './study.mjs'
import {aggregate} from './academic.mjs'
import {buildNotebook,THRESHOLD,GREY} from './notebook.mjs'
const props=defineProps({bridge:Object,passages:Array,rows:Array,row:Object,title:String,example:Function,custom:Boolean,audioError:String,options:Object,speaking:Boolean,task:Object})
const emit=defineEmits(['focus','pause','speak','stop','flash','manage','settings','task'])
const pages=[['Today',CalendarCheck],['Patterns',Layers],['Talk',Presentation],['Notebook',BookMarked],['Words',SpellCheck]]
const lib=computed(()=>props.bridge.library),store=computed(()=>lib.value.journal)
const panel=ref(),deck=ref(),page=ref('Today'),message=ref(''),failure=ref(''),loading=ref(false)
const goals=ref({}),now=ref(Date.now()),resumeList=ref([])
const words=ref([]),phrases=ref([]),entries=ref([]),patterns=ref([]),own=ref([]),talks=ref([]),highlights=ref([]),collections=ref([]),papers=ref([])
const drafts=ref([]),marks=shallowRef([])
// Why the word is kept decides its card: misspoken words are said, words only mistyped are spelled by ear.
const wordCard=v=>({id:'word/'+v.word,kind:'word',answer:v.word,src:v.sources?.[0],source:v.sources?.[0]?.title,state:v.state,comment:v.comment||'',spoken:(v.missed||0)>0&&v.missed>=(v.slips??v.errors??0),typed:!v.marks&&!v.saved&&(v.errors||0)>0&&(v.errors||0)>(v.missed||0),...(v.example?{context:v.example}:{})})
const sentenceCard=r=>({id:'sentence/'+r.id,kind:'sentence',key:r.id,answer:r.text,source:r.title,state:r.state})
const noteCard=n=>({id:'phrase/'+n.key,kind:'phrase',key:n.key,answer:n.phrase,context:n.context,source:n.source,state:n.state})
// New words today are capped by Settings → Words → New words a day.
const newToday=ref(0)
const newLeft=computed(()=>Math.max(0,(props.options?.newWords??20)-newToday.value))
const cardOptions=computed(()=>({front:props.options?.cardFront,answer:props.options?.cardAnswer}))
const dueWords=computed(()=>dailyWords(words.value,now.value,newLeft.value).map(wordCard))
const duePhrases=computed(()=>due(phrases.value,now.value).map(noteCard))
const dueSentences=computed(()=>due(entries.value,now.value).map(sentenceCard))
const patternsDue=computed(()=>duePatterns(patterns.value,now.value))
const daily=computed(()=>{
  const lists=[wordFlow(dueWords.value,cardOptions.value),flow(duePhrases.value,'cloze'),flow(dueSentences.value,'dictation')]
  const items=[]
  for(let i=0;i<Math.max(...lists.map(l=>l.length));i++)for(const list of lists)if(list[i])items.push(list[i])
  return items.slice(0,goals.value.cards||10)
})
// Today: one sentence for your own paper, or a step that was chosen from the list. guided: the open page is such a task, and leads back here.
const written=computed(()=>[...patterns.value.flatMap(p=>p.uses),...own.value])
const plan=ref(),record=ref({}),chosen=ref(''),guided=ref(false)
const today=computed(()=>planFor({record:record.value,due:daily.value.length,cards:goals.value.cards,patternsDue:patternsDue.value.length,patternsSaved:patterns.value.length,chosen:chosen.value,doing:props.task?.id}))
const week=computed(()=>weekSentences(written.value,new Date(now.value)))
// The step to begin on the practice page once this window has closed, and the step to show when it is done.
let then='',kept=''
// What the task of the day left behind, to look at or to use elsewhere.
const readings=ref([])
const made=computed(()=>{
  const id=today.value.main.id,since=new Date(now.value).setHours(0,0,0,0),many=(n,word)=>n+' '+word+(n===1?'':'s')
  const last=list=>list.filter(x=>x.at>=since).sort((a,b)=>b.at-a.at)[0]
  if(id==='read')return {label:'The main point, in your words',text:last(readings.value.flatMap(e=>e.tries))?.answer}
  if(['first','use','pattern'].includes(id))return {label:'Your new sentence',text:last(written.value)?.text,copy:true}
  const {heard,heardTried,said,reviewed}=record.value
  if(id==='type')return {label:heardTried?'You caught '+heard+' of '+many(heardTried,'word')+' the first time you heard them.':'You typed 3 sentences by ear.'}
  if(id==='say')return {label:'You said '+many(said||0,'sentence')+' without looking.'}
  if(id==='hear')return {label:'You listened to a part of the paper.'}
  if(id==='talk')return {label:'You gave your talk in 3 rounds.'}
  return {label:'You reviewed '+many(reviewed||0,'card')+'.'}
})
async function copyMade(text){
  try{await props.bridge.copy(text);message.value='Copied'}catch{failure.value='Could not copy the text.'}
}
const unfinished=computed(()=>resumeList.value.filter(c=>c.dictId!=='daily'))  // the daily review goes on from its step
const dueKinds=computed(()=>[dueWords,duePhrases,dueSentences,patternsDue].filter(l=>l.value.length).length)
const otherPapers=computed(()=>papers.value.filter(p=>p.key!==lib.value.key&&p.completed<p.total).slice(0,4))
function startStep(id){
  chosen.value=id
  if(['hear','type','say'].includes(id)){then=kept=id;return panel.value.close()}
  if(id==='review'){
    const open=resumeList.value.find(c=>c.dictId==='daily')
    return open?resume(open):start('daily','Daily review',daily.value,true)
  }
  if(id==='read'||id==='first'||id==='talk')navigate({read:'Reading',first:'Write',talk:'Talk'}[id])
  else if(id==='pattern'&&patternsDue.value.length)reviewPattern()
  else{
    const p=patternToUse(patterns.value,p=>patternDue(p)<=now.value,new Date(now.value))
    if(p)practiceSaved(p)
  }
  guided.value=true
}
// A finished step goes back to Today, which shows the result. Everything else goes back to the paper.
function stepDone(note){
  if(!guided.value)return loopDone(note)
  navigate('Today')
}
let generation=0,clock,scan=0
function refresh(){
  const s=store.value
  if(s.error())failure.value='Learning data cannot be saved. Check your Zotero profile and disk space.'
  const kept=Object.values(s.read('entries')).sort((a,b)=>b.updated-a.updated)
  entries.value=kept.filter(e=>!e.kind)
  patterns.value=kept.filter(isPattern)
  own.value=s.read('entries',OWN)?.uses||[]
  talks.value=kept.filter(isTalk)
  readings.value=kept.filter(e=>e.kind==='reading')
  drafts.value=Object.values(s.read('drafts')).filter(v=>v.draft?.trim()).sort((a,b)=>b.updated-a.updated)
  resumeList.value=Object.values(s.read('sessions')).filter(c=>c.index<c.items.length)
  for(const phrase of phrases.value)phrase.state=props.bridge.study.read('card.'+phrase.key)
  goals.value=s.read('goals')
  newToday.value=props.bridge.study.read('day.'+dayKey())?.newWords||0
  now.value=Date.now()
  record.value=props.bridge.study.read('day.'+dayKey())||{}
  // The words to learn are the word notebook's: mistyped or misspoken often enough, highlighted, or added.
  words.value=buildNotebook({typed:aggregate(lib.value.vocabulary(),lib.value.state),marks:marks.value,
    threshold:props.options?.notebookThreshold||THRESHOLD,state:lib.value.state}).filter(v=>v.status==='active').sort((a,b)=>b.added-a.added)
  papers.value=lib.value.describe(lib.value.queue())
}
async function load(){
  refresh()
  const id=++generation
  loading.value=true
  phrases.value=[];highlights.value=[]
  try{
    const notes=await props.bridge.notes()
    if(id===generation)phrases.value=notes.map(n=>({...n,state:props.bridge.study.read('card.'+n.key)}))
  }catch{failure.value='Could not load phrase notes.'}
  try{
    const found=await lib.value.markedWords?.(props.options?.notebookColor||GREY)
    if(id===generation&&found){marks.value=found;refresh()}
  }catch{failure.value='Could not read the highlighted words.'}
  try{
    const list=await props.bridge.highlights()
    if(id===generation)highlights.value=list.map(r=>asSource(r))
  }catch{failure.value='Could not load highlights.'}
  if(id===generation)loading.value=false
}
function asSource(row){
  if(!row)return null
  const pdf=row.pdf||lib.value.key
  return {...row,pdf,title:row.title||props.title,id:row.id||sourceID(pdf,row)}
}
function saveEntry(row,kind='favorite'){
  const r=asSource(row)
  if(!r||!lib.value)return
  const old=store.value.read('entries',r.id)
  const data={...r,...old,updated:Date.now(),[kind]:true}
  if(kind==='mistake')data.errors=(old?.errors||0)+1
  if(!store.value.put('entries',r.id,data))return emit('flash','Could not save sentence')
  if(panel.value?.open){refresh();message.value='Saved in Notebook'}
  else if(kind!=='mistake')emit('flash','Saved in Notebook')
}
function removeEntry(item){
  if(!window.confirm('Remove this local notebook entry and its review schedule? Zotero notes stay unchanged.'))return
  store.value.put('entries',item.id,null);refresh()
}
function navigate(name){
  if(page.value==='Session')deck.value.suspend()
  loop.value?.flush()
  talk.value?.flush();reading.value?.flush();first.value?.flush()
  if(name==='Today'||name==='Patterns'||name==='Talk'||name==='Notebook'||name==='Words')refresh()
  emit('stop')
  message.value=''
  guided.value=false
  page.value=name
  nextTick(()=>{if(panel.value)panel.value.scrollTop=0;if(name==='Today')plan.value?.focus()})
}
function open(name='Today',row){
  emit('pause')
  chosen.value=kept;kept=''
  failure.value=message.value=''
  if(!panel.value.open)panel.value.showModal()
  clearInterval(clock)
  clock=setInterval(()=>{now.value=Date.now();if(page.value==='Today')refresh()},60000)
  collections.value=lib.value.collections()
  load()
  if(name==='Pattern')practicePattern(row||props.row)
  else navigate(name)
}
function suspend(){
  if(page.value==='Session')deck.value?.save()
  loop.value?.flush();talk.value?.flush();reading.value?.flush();first.value?.flush()
}
function close(){
  clearInterval(clock);generation++;scan++;scanning.value=false
  deck.value?.suspend();loop.value?.flush();talk.value?.flush();reading.value?.flush();first.value?.flush();page.value='Today';emit('stop');emit('focus')
  if(then){const id=then;then='';emit('task',id)}
}
window.addEventListener('pagehide',suspend)
onBeforeUnmount(()=>{window.removeEventListener('pagehide',suspend);close()})
function start(key,name,items,scheduled=false,cache=null){
  if(!items.length)return
  const prior=store.value.read('sessions',key)
  if(!cache&&prior&&!window.confirm('Replace the unfinished '+prior.mode+' session? Cancel to keep it and resume from Today.'))return
  navigate('Session')
  deck.value.start(key,name,items,scheduled,cache)
}
function resume(c){
  const current=store.value.read('sessions',c.dictId)
  if(!current){refresh();return}
  start(current.dictId,current.mode,current.items,current.scheduled,current)
}
// Extra practice uses the same cards as review but leaves review dates unchanged.
function startWords(items,review=false){
  const list=review?dailyWords(items,Date.now(),newLeft.value):items
  start('words',review?'Word review':'Word practice',wordFlow(list.map(wordCard),cardOptions.value),review)
}
function reviewNotes(items){open();start('phrases','Phrase review',flow(items.map(noteCard),'cloze'),true)}
function reviewWords(items,review){open();startWords(items,review)}
const wordQuery=ref('')
const filteredWords=computed(()=>words.value.filter(v=>v.key.includes(wordQuery.value.trim().toLowerCase())))
const filter=ref('All'),query=ref(''),sentenceMode=ref('followWrite')
const notebook=computed(()=>(filter.value==='Highlights'?highlights.value:entries.value.filter(r=>filter.value==='All'||r[filter.value])).filter(r=>(r.text+' '+r.title).toLowerCase().includes(query.value.toLowerCase())))
function practiceSentences(rows){start('sentences','Sentence practice',flow(rows.map(sentenceCard),sentenceMode.value))}
const corpus=shallowRef(null),source=ref('paper'),search=ref(''),category=ref(''),section=ref(''),scanning=ref(false),scanStatus=ref('')
const currentRows=computed(()=>props.rows.map(asSource))
const allRows=computed(()=>corpus.value||currentRows.value)
const groups=computed(()=>patternGroups(allRows.value,search.value,category.value,section.value))
const categories=computed(()=>[...new Set(allRows.value.map(r=>extractPattern(r.text)?.category).filter(Boolean))])
const sections=computed(()=>[...new Set(allRows.value.map(r=>r.section).filter(Boolean))])
async function indexPapers(){
  const id=++scan
  scanning.value=true;section.value=category.value=search.value=scanStatus.value=''
  try{
    if(source.value==='paper'){corpus.value=null;return}
    const keys=source.value==='queue'?lib.value.queue():(await lib.value.list(Number(source.value))).map(r=>r.key)
    const rows=[]
    let missed=0
    for(const [i,key] of keys.entries()){
      if(id!==scan)return
      scanStatus.value='Reading '+(i+1)+' / '+keys.length
      try{
        const meta=lib.value.metadata(key)
        const {text,blocks}=await lib.value.example(key)
        let parsed=window.parsePaper(text,blocks,true)
        if(!parsed.length)parsed=window.parsePaper(text,[],true)
        if(!parsed.length)missed++
        for(const s of parsed)for(const r of s.rows)if(extractPattern(r.text))rows.push(asSource({...r,...meta}))
      }catch{missed++}
    }
    if(id!==scan)return
    corpus.value=rows
    scanStatus.value=(keys.length-missed)+' PDFs read · '+missed+' unavailable or empty'
  }catch{failure.value='Could not read this collection.'}
  finally{if(id===scan)scanning.value=false}
}
function practiceGroup(g){
  start('patterns','Pattern recall',g.examples.map((r,i)=>({id:r.id+'/'+i,answer:extractPattern(r.text).phrase,context:r.text,source:r.title,kind:'pattern',step:'cloze'})))
}
// Practicing one pattern: PatternLoop.vue, on a sentence of any paper.
const loop=ref(),talk=ref(),first=ref(),loopReview=ref(false),loopSaved=ref(false),model=ref(null),loopStep=ref(1),loopTurn=ref(0)
const currentID=computed(()=>props.row&&asSource(props.row).id)
function practicePattern(row,step=1,review=false,saved=false){
  if(!row)return
  loop.value?.flush()
  loopReview.value=review;loopSaved.value=saved
  model.value=asSource(row)
  loopStep.value=step;loopTurn.value++
  message.value=''
  page.value='Pattern'
  nextTick(()=>{panel.value.scrollTop=0})
}
// A due pattern is reviewed: rebuild it, then use it in a new sentence. Practice before its day leaves the date alone.
const practiceSaved=p=>practicePattern(p.source,2,patternDue(p)<=Date.now(),true)
function reviewPattern(){refresh();const p=patternsDue.value[0];p?practiceSaved(p):navigate('Today')}
// Checking what was understood: ReadingCheck.vue, on the parts of this paper. It hides the page behind while you recall.
const reading=ref(),covered=ref(false)
function loopDone(note){panel.value.close();if(note)emit('flash',note)}
// Newest first: sentences written with a pattern can go into a talk.
const mySentences=computed(()=>[...written.value].sort((a,b)=>b.at-a.at).map(u=>u.text))
const myPatterns=computed(()=>{
  const q=search.value.trim().toLowerCase()
  return patterns.value.filter(p=>(!category.value||p.category===category.value)&&
    [p.pattern,p.source.text,p.source.title,...p.uses.map(u=>u.text)].join(' ').toLowerCase().includes(q))
})
function removePattern(p){
  if(!window.confirm(p.uses.length?'Remove this pattern and your '+p.uses.length+(p.uses.length===1?' sentence':' sentences')+' with it?':'Remove this pattern?'))return
  store.value.put('entries',p.id,null);refresh()
}
defineExpose({open,saveEntry,suspend,reviewNotes,reviewWords})
</script>
<template>
<dialog ref="panel" class="workspace9" :class="{covered}" @close="close">
  <div class="top9">
    <b>Type Papers</b>
    <button v-for="[key,icon] in pages" :key="key" :class="{selected:key===page||key==='Patterns'&&['Pattern','Write'].includes(page)}" @click="navigate(key)"><component :is="icon"/>{{key}}</button>
    <button title="Close workspace" @click="panel.close()"><X/></button>
  </div>
  <div class="body9">
    <p v-if="failure" class="error" role="alert">{{failure}}</p>
    <p v-if="message" class="success" role="status">{{message}}</p>
    <template v-if="page==='Today'">
      <TodayPlan ref="plan" :main="today.main" :more="today.more" :made="made" :week="week" :now="now" :doing="task" :loading="loading"
        @start="startStep" @copy="copyMade" @close="panel.close()">
      <div class="card9 line9" v-for="c in unfinished" :key="c.dictId"><b>{{c.mode}} · {{c.index}} / {{c.items.length}}</b><button class="resume9" @click="resume(c)">Resume →</button></div>
      <details v-if="drafts.length"><summary>Writing drafts · {{drafts.length}}</summary>
        <button v-for="entry in drafts" :key="entry.model.id" class="paper-item" @click="practicePattern(entry.model,3)">{{entry.draft.slice(0,110)}} →</button>
      </details>
      <div v-if="dueKinds>1" class="card9 line9 due9"><span>Review one kind</span>
        <button v-if="dueWords.length" @click="start('words','Word review',wordFlow(dueWords,cardOptions),true)">{{dueWords.length}} {{dueWords.length===1?'word':'words'}}</button>
        <button v-if="duePhrases.length" @click="start('phrases','Phrase review',flow(duePhrases,'cloze'),true)">{{duePhrases.length}} {{duePhrases.length===1?'phrase':'phrases'}}</button>
        <button v-if="dueSentences.length" @click="start('sentences','Sentence review',flow(dueSentences,'dictation'),true)">{{dueSentences.length}} {{dueSentences.length===1?'sentence':'sentences'}}</button>
        <button v-if="patternsDue.length" id="patterns9" title="Rebuild a saved pattern from memory, then use it in a new sentence" @click="reviewPattern">{{patternsDue.length}} {{patternsDue.length===1?'pattern':'patterns'}}</button>
      </div>
      <button v-for="p in otherPapers" :key="p.key" class="paper-item" @click="lib.open(lib.queue(),p.key,'Paper');panel.close()">{{p.title}} · {{p.completed}} / {{p.total}}</button>
      </TodayPlan>
    </template>
    <template v-if="page==='Patterns'">
      <div class="line9"><h2>My patterns</h2><small>{{myPatterns.length}} saved</small><button v-if="patternsDue.length" class="primary" @click="reviewPattern">Review · {{patternsDue.length}}</button></div>
      <p v-if="!patterns.length">Press Alt + I on a good sentence to save its pattern and practice it.</p>
      <div v-for="p in myPatterns" :key="p.id" class="card9 my-pattern">
        <p class="my-frame">{{p.pattern}}</p>
        <p v-for="u in p.uses.slice().reverse()" :key="u.at" class="my-use">{{u.text}}</p>
        <div class="line9"><button class="link9" title="Open the PDF" @click="lib.source(p.source.pdf,p.source.page)"><span>{{p.source.title}}</span><ExternalLink/></button><small class="my-due">{{patternDue(p)<=now?'Due now':'Comes back '+comesBack(p,now)}}</small><span class="tools9"><button @click="removePattern(p)">Remove</button><button class="primary" @click="practiceSaved(p)">{{patternDue(p)<=now?'Review':'Practice'}}</button></span></div>
      </div>
      <div class="card9 line9 write-first"><span><b>Write first, then see how authors say it</b><small>Say it in your own words. Then compare with sentences from your papers.</small></span><button id="write-first" class="primary" @click="navigate('Write')">Start</button></div>
      <div class="line9"><h2>Find patterns in papers</h2><small>{{groups.length}} expressions</small></div>
      <div class="line9">
        <select aria-label="Pattern source" v-model="source" :disabled="scanning" @change="indexPapers">
          <option value="paper">Current passage</option><option value="queue">Practice queue</option><option value="0">Selected Zotero items</option>
          <option v-for="c in collections" :key="c.id" :value="String(c.id)">{{c.name}}</option>
        </select>
        <button v-if="scanning" @click="scan++;scanning=false;corpus=null;source='paper';scanStatus='Scan canceled'">Cancel</button><button v-else @click="indexPapers">Refresh</button>
        <small>{{scanStatus}}</small>
      </div>
      <div class="line9">
        <input type="search" v-model="search" placeholder="Phrase, paper, author, journal or year">
        <select v-model="category" aria-label="Function"><option value="">All functions</option><option v-for="c in categories" :key="c">{{c}}</option></select>
        <select v-model="section" aria-label="Section"><option value="">All sections</option><option v-for="s in sections" :key="s">{{s}}</option></select>
      </div>
      <p v-if="!groups.length&&!scanning">No matching expressions. Choose another collection or adjust your filters.</p>
      <details v-for="g in groups" :key="g.id" class="card9">
        <summary><b>{{g.phrase}}</b> · {{g.category}}<small> · {{g.examples.length}} examples in {{g.papers.size}} PDFs</small></summary>
        <div class="line9"><span>{{g.pattern}}</span><button @click="practiceGroup(g)">Practice gaps</button></div>
        <div class="example9" v-for="(r,i) in g.examples" :key="i">
          <div>{{r.text}}</div>
          <div class="line9"><button @click="lib.source(r.pdf,r.page)">{{r.title}} · {{r.section}} ↗</button><button @click="saveEntry(r)">Save</button><button class="primary" @click="practicePattern(r)">Practice pattern</button></div>
        </div>
      </details>
    </template>
    <template v-if="page==='Notebook'">
      <div class="line9"><h2>Sentence notebook</h2><button v-if="row&&!custom" @click="saveEntry(row)"><Star/> Save current</button></div>
      <div class="line9"><select v-model="filter" aria-label="Notebook filter">
        <option>All</option><option value="favorite">Favorites</option><option value="mistake">Mistakes</option><option value="imitation">Imitations</option><option value="Highlights">Current PDF highlights</option>
      </select><input type="search" v-model="query" placeholder="Search sentences or titles"></div>
      <div class="line9">
        <select aria-label="Sentence mode" v-model="sentenceMode"><option value="followWrite">Copy</option><option value="dictation">Dictation</option><option value="cloze">Cloze</option></select>
        <button class="primary" :disabled="!notebook.length" @click="practiceSentences(notebook)">Practice · {{notebook.length}}</button>
      </div>
      <p v-if="!notebook.length">Save a sentence from the paper, or switch to current PDF highlights.</p>
      <div class="card9" v-for="r in notebook" :key="r.id">
        <small>{{r.imitation?'Imitation':r.favorite?'Favorite':r.mistake?'Mistake':'Highlight'}} {{r.errors?' · '+r.errors+' incorrect keys':''}} · {{r.section}}</small>
        <p>{{r.text}}</p>
        <details v-if="r.original"><summary>Original and pattern</summary>{{r.original}}<p>{{r.pattern}}</p></details>
        <div class="line9"><button @click="lib.source(r.pdf,r.page)">{{r.title}} ↗</button>
          <button @click="practiceSentences([r])">Practice</button><button @click="practicePattern(r)">Practice pattern</button>
          <button v-if="filter==='Highlights'" @click="saveEntry(r)">Save</button><button v-else @click="removeEntry(r)">Remove</button>
        </div>
      </div>
    </template>
    <template v-if="page==='Pattern'&&model">
      <div class="line9 loop-from"><small>{{model.title}}</small><button v-if="row&&!loopReview&&model.id!==currentID" @click="practicePattern(row)">Use the current sentence instead</button></div>
      <PatternLoop ref="loop" :key="model.id+loopTurn" :bridge="bridge" :source="model" :step="loopStep" :options="options" :start-speaking="speaking" :review="loopReview" :saved="loopSaved" :left="guided?0:patternsDue.length" @next="reviewPattern" @speak="text=>emit('speak',text)" @stop="emit('stop')" @saved="refresh" @done="stepDone"/>
    </template>
    <template v-if="page==='Reading'">
      <ReadingCheck ref="reading" :bridge="bridge" :sections="passages" :row="row" :title="title" :options="options" :once="guided" @cover="covered=$event" @stop="emit('stop')" @done="stepDone()"/>
    </template>
    <TalkPractice v-if="page==='Talk'" ref="talk" :bridge="bridge" :talks="talks" :mine="mySentences" :options="options" :once="guided" @stop="emit('stop')" @changed="refresh" @done="stepDone()"/>
    <WriteFirst v-if="page==='Write'" ref="first" :bridge="bridge" :rows="currentRows" @speak="text=>emit('speak',text)" @stop="emit('stop')" @saved="refresh" @done="stepDone"/>
    <template v-if="page==='Words'">
      <div class="line9"><h2>Vocabulary practice</h2><button @click="panel.close();emit('manage')">Open word notebook</button></div>
      <div class="line9"><input type="search" v-model="wordQuery" placeholder="Filter notebook words">
      <button class="primary" id="words9" :disabled="!filteredWords.length" @click="startWords(filteredWords)">Practice · {{filteredWords.length}}</button></div>
      <p>New words are met in their sentence first; known words are recalled from a blank. Extra practice leaves review dates unchanged.</p>
      <p v-if="!filteredWords.length">Your word notebook has no words to learn yet. Highlight words in grey in Zotero, or right-click a word and choose Vocabulary → Add to word notebook.</p>
      <button v-for="v in filteredWords.slice(0,100)" :key="v.word" class="paper-item" @click="startWords([v])"><span>{{v.word}}</span><small>{{[v.marks&&'highlighted',v.errors&&'mistyped '+v.errors+'×',v.missed&&'misspoken '+v.missed+'×',v.saved&&!v.marks&&!v.errors&&!v.missed&&'added'].filter(Boolean).join(' · ')}} · {{v.papers}} {{v.papers===1?'paper':'papers'}}</small>Practice →</button>
    </template>
    <p v-if="page==='Session'&&audioError" class="error">{{audioError}}</p>
    <DeckPractice ref="deck" v-show="page==='Session'" :bridge="bridge" :example="example" :options="options" @settings="emit('settings')" @stop="emit('stop')" @speak="text=>emit('speak',text)" @refresh="refresh" @finish="navigate('Today')"/>
  </div>
</dialog>
</template>
