<!-- Adapted from TypeWords TypingArticle.vue (GPL-3.0), 2026-12-20.
     Replaced Nuxt stores, audio and book controls with a local PDF session. -->
<script setup>
import { shallowRef, reactive, watch, toRefs, ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import Workspace from './Workspace.vue'
import {passageKey} from './learning.mjs'
import {Sun,Moon,Download,Upload} from 'lucide-vue-next'
import {useReadAloud} from './readAloud.mjs'
import {useTheme} from './theme.mjs'
import ArticleList from './ArticleList.vue'
import Report from './Report.vue'
import {extractPattern} from './study.mjs'
import {spans,advance,simple,summary,aggregate,mark,newRun,citations,visibleWords} from './academic.mjs'
import { Library, ChartColumn, Maximize2, Headphones, SpellCheck, GraduationCap, Layers, NotebookPen, Languages, BookOpen, Lightbulb, Volume2, VolumeX, Square, List, PencilLine, RotateCcw, ChevronRight, ChevronLeft, Keyboard, Timer, Gauge, Crosshair, Settings2, BookA, X, Eye, EyeOff, Search, Check, CornerDownLeft, PanelLeft, Cloud } from 'lucide-vue-next'
import PracticeLayout from './PracticeLayout.vue'
import Mistakes from './Mistakes.vue'
import WordNotebook from './WordNotebook.vue'
import {onContextMenu,menuOpen} from './menu.js'
import {resumeWithCitations,sourceKey,wrongWord,recordWrong,fingerprint} from './session.mjs'
import WritingStudio from './WritingStudio.vue'
import {dayKey} from './study.mjs'
import PaperTools from './PaperTools.vue'
import WordLookupPopover from './WordLookupPopover.vue'
import {lookupWord,closeWordLookup,wordLookupState} from './useWordLookup'
import {useTranslation,languages} from './translation'
import {getShortcutKey} from './shortcuts.mjs'
import {onTyping, del, passWrong} from './typing.mjs'
import {usePlaySentenceAudio,useKeySounds} from './speech.js'
import {NATURAL_VOICES,NATURAL_PREFIX,prepare,warmUp} from './natural.js'
import Space from './Space.vue'
import TypingWord from './TypingWord.vue'
const title=ref('Type Papers'), message=ref('Extracting PDF text…'), sentences=ref([]), index=ref(0)
const input=ref(), picker=ref(), editor=ref(), source=ref(), settings=ref(), query=ref('')
const options=reactive({language:"zh-CN",articleSound:true,articleSoundSpeed:1,articleSoundVolume:80,voice:'',
  autoPlayFirstSentence:false,wordSound:true,wordSoundSpeed:1,wordSoundVolume:80,repeats:1,delay:.5,keyboardSound:false,effectSound:false,effectVolume:30,collectWrong:true,notebookThreshold:3,notebookColor:'#aaaaaa',
  outline:true,syncNote:true,hideCitations:true,references:true,links:true,numbers:true,math:true,abbreviations:false,sentenceErrors:true,ignoreSimple:false,autoAdvance:true,stopOnError:false,ignoreSymbol:false,skipSpace:false,ignoreCase:false,mask:false,size:20,serif:false,theme:'system',layout:2})
const {ignoreCase,mask,size,serif}=toRefs(options)
const {playSentenceAudio,stop,speaking,audioError,voices,naturalStatus}=usePlaySentenceAudio(options)
const reader=useReadAloud({sentences:()=>sentences.value,play:playSentenceAudio,stop})
const {cursor:readingAt,active:reading,spoken}=reader
const {dark,toggleTheme}=useTheme(options)
const typed=ref(''), mistake=ref(''), expected=ref(''), misses=ref({})  // misses: sentence offset -> wrong key left in place
let saveOptions=()=>{}, started=false, announced=false
function configure(json,remember){
  try {
    const values=JSON.parse(json||'{}')
    for(const key of Object.keys(options)){
      if(typeof values[key]===typeof options[key]) options[key]=values[key]
    }
  } catch {}
  if(!json?.includes('wordSound'))options.wordSound=options.articleSound
  // Layout 2 (2026-12-21) tightened the reading column; move the old 25 px default to the new one.
  if(json&&!/"layout":[2-9]/.test(json)&&options.size===25)options.size=20
  saveOptions=remember
}
watch(options,()=>saveOptions(JSON.stringify(options)))
watch(mask,()=>nextTick(()=>positionSentence()))
watch(()=>options.articleSound, enabled=>{if(!enabled) {stop();audioError.value=""} else announced=false})
const attempts=ref(0), hits=ref(0), elapsed=ref(0), focused=ref(false)
let save=()=>{}, raw='', last=0
const target=computed(()=>sentences.value[index.value] || '')
const done=computed(()=>!!target.value && typed.value===target.value)
const final=computed(()=>index.value===sentences.value.length-1)
const workspace=ref()
function openWorkspace(name='Review',row){
  savePracticeData()
  workspace.value?.open(name,row)
}
function favorite(row){
  if(info.value?.kind==='custom')return flash('Choose a PDF sentence to save')
  workspace.value?.saveEntry(row)
}
const settingTabs=['Typing','Audio','Auto-fill','Display','Data'],settingTab=ref('Typing'),backupStatus=ref(''),backupBusy=ref(false)
const queue=ref(),report=ref(),run=ref(newRun()),analysis=ref(),sample=ref(''),request=ref('')
const ranges=computed(()=>spans(target.value,options))
const stats=computed(()=>summary(run.value,sentences.value.length,attempts.value,hits.value,elapsed.value))
const progress=computed(()=>100*stats.value.completed/(stats.value.total||1))
const globalWords=ref([]),pattern=computed(()=>extractPattern(sample.value))
function pickSection(name){
  const section=sections.value.findIndex(s=>s.name.toLowerCase()===name.toLowerCase())
  if(!allRows.value.length)return
  if(name!=='Paper'&&section>=0){
    const s=sections.value[section]
    practiceRows(s.rows,s.name,{kind:'section',section})
  }else{
    practiceRows(allRows.value,'Paper',{kind:'paper'})
    if(name!=='Paper')flash('Section unavailable. Showing the whole paper.')
  }
}
// TypeWords exports and imports its local data as JSON. Zotero keeps ours in the profile.
async function backupData(action){
  if(!bridge.value.backup||backupBusy.value)return
  backupBusy.value=true
  backupStatus.value=''
  try{
    if(action==='save')savePracticeData()
    const result=await bridge.value.backup[action]()
    if(result?.cancelled)return
    backupStatus.value=action==='save'
      ?'Saved '+result.papers+' papers and '+result.settings+' settings to '+result.path
      :'Backup restored.'
  }catch(e){backupStatus.value=(action==='save'?'Could not export: ':'Could not restore: ')+(e?.message||e)}
  finally{backupBusy.value=false}
}
function restart(){
  if(!stats.value.complete&&attempts.value&&!window.confirm('Reset this attempt and start over?'))return
  resetRun()
}
// TypeWords offers dictation of the whole chapter after copying it (DictationChapter).
function dictatePassage(){
  mask.value=true
  resetRun()
  flash('Dictation · Listen and type the passage again')
}
function resetRun(){
  run.value=newRun()
  attempts.value=hits.value=elapsed.value=0
  go(0,false)
  save(0)
  queueSave()
}
function firstUnfinished(){
  const i=sentences.value.findIndex((_,n)=>!run.value.finished.includes(n))
  if(i>=0&&(i!==index.value||done.value||run.value.partial))go(i)
}
function showReport(){if(target.value){syncNote();report.value.open()}}
function showQueue(){savePracticeData();if(bridge.value.library)queue.value.open()}
function saveGlobal(item){
  bridge.value.library?.rate(item.word,item.status,item.state)
  const local=mistakes.value.find(m=>m.word===item.word)
  if(local){local.status=item.status;local.state=item.state;saveWords()}
}
function vocabulary(){
  savePracticeData()
  const lib=bridge.value.library
  globalWords.value=lib?aggregate(lib.vocabulary(),lib.state):mistakes.value
  book.value.open()
}
function addWord(raw,row,status){
  const word=raw.toLowerCase()
  if(!/^[\p{L}][\p{L}'-]{0,71}$/u.test(word)||info.value?.kind==='custom')return flash('Choose a word from a PDF.')
  const source={id:fingerprint(row.text),page:row.page,key:row.key}
  const state=bridge.value.library?.state(word)?.state||mistakes.value.find(m=>m.word===word)?.state||{}
  let item=mistakes.value.find(m=>m.word===word)
  if(!item){
    item={word,errors:0,first:Date.now(),last:Date.now(),source,status,state,saved:status==='active'}
    mistakes.value.push(item)
  }else{item.status=status;item.source=source;item.last=Date.now();if(status==='active')item.saved=true}
  saveGlobal(item)
  saveWords()
  flash(status==='active'?'Added to word notebook':'Word ignored')
}
// Parsed papers for notebook contexts. Keep a few so browsing words stays quick.
const paperRows=new Map()
async function rowsOf(pdf){
  if(pdf===bridge.value.library?.key)return allRows.value
  if(!paperRows.has(pdf)){
    if(paperRows.size>=4)paperRows.delete(paperRows.keys().next().value)
    paperRows.set(pdf,bridge.value.library.example(pdf).then(({text,blocks})=>window.parsePaper(text,blocks,true).flatMap(s=>s.rows)))
  }
  try{return await paperRows.get(pdf)}catch{paperRows.delete(pdf);return []}
}
async function example(src){
  if(src.annotation){
    // A highlight holds only the marked words. Find the one sentence on its page that contains them.
    const rows=await rowsOf(src.pdf)
    const hit=window.highlightedRows([{key:src.annotation,text:src.text,page:src.page,color:''}],rows,'',true)[0]
    return hit&&hit.text!==hit.excerpt?hit.text:''
  }
  if(src.pdf===bridge.value.library?.key)return mistakeContext({source:src})?.text
  try{
    return (await rowsOf(src.pdf)).find(r=>fingerprint(r.text)===src.id||fingerprint(window.cleanProse(r.text))===src.id)?.text
  }catch{return ''}
}
function analyze(row){sample.value=row.text;analysis.value.showModal()}
async function grammar(){
  try{await bridge.value.copy(sample.value);bridge.value.library.grammar()}
  catch{flash('Could not open grammar service')}
}
function menuTranslation(text){hide();request.value=text;consent.value.showModal()}


// Show the sentences around the current one as the paper's paragraphs, with headings.
// Each sentence sits on its own line, and paragraphs are separated by a blank line.
const paragraphs=computed(()=>{
  const list=sourceRows.value,i0=index.value,out=[]
  if(!list.length||!sentences.value.length)return out
  const same=(a,b)=>a&&b&&a.para!=null&&a.para===b.para
  const startOf=i=>{while(i>0&&same(list[i-1],list[i]))i--;return i}
  const endOf=i=>{while(i<list.length-1&&same(list[i+1],list[i]))i++;return i}
  let a=startOf(i0),b=endOf(i0)
  for(let n=0;n<2&&a>0;n++)a=startOf(a-1)
  for(let n=0;n<3&&b<list.length-1;n++)b=endOf(b+1)
  a=Math.max(a,i0-30);b=Math.min(b,i0+40)
  for(let i=a;i<=b;i++){
    const row=list[i],prev=list[i-1]
    if(row.sec!=null&&(!prev||prev.sec!==row.sec)){
      const head=sections.value[row.sec]
      if(head&&head.name!=='Paper')out.push({kind:'heading',key:'h'+i,level:head.level||1,number:head.number||'',text:head.name})
    }
    const group=out.at(-1)
    if(group?.kind==='para'&&same(prev,row))group.ids.push(i)
    else out.push({kind:'para',key:'p'+i,ids:[i]})
  }
  return out
})
// Sentences typed in this attempt, or at any time before (matched by content).
const typedLines=computed(()=>{
  const done=doneIds.value,finished=new Set(run.value.finished)
  return new Set(sentences.value.flatMap((t,i)=>finished.has(i)||done.has(fingerprint(t))?[i]:[]))
})
const speed=computed(()=>elapsed.value>1000?Math.round(hits.value*12000/elapsed.value):0)
const accuracy=computed(()=>attempts.value?Math.round(1000*hits.value/attempts.value)/10:100)
const time=computed(()=>[Math.floor(elapsed.value/60000),Math.floor(elapsed.value/1000)%60].map(x=>String(x).padStart(2,'0')).join(':'))
// Hidden citations are skipped like auto-filled text, so the caret never stops inside one.
const hidden=text=>options.hideCitations?citations(text):[]
function contextWords(text){return visibleWords(text,hidden(text)).map(w=>({start:w.start,text:w.word+(w.nextSpace?' ':'')}))}
const words=computed(()=>visibleWords(target.value,hidden(target.value)).map(({start,end,word,nextSpace})=>{
  return {start,word,input:typed.value.slice(start,end),type:'word',nextSpace,
    current:typed.value.length>=start && typed.value.length<=end,space:typed.value.length===end,
    wrong:mistake.value && typed.value.length>=start && typed.value.length<=end ? mistake.value : '',
    misses:Object.fromEntries(Object.entries(misses.value).filter(([k])=>k>=start&&k<end).map(([k,v])=>[k-start,v])),
    spaceMiss:misses.value[end]}
}))
const results=computed(()=>{
  const q=query.value.trim().toLowerCase()
  const found=[]
  for(let i=0;i<sentences.value.length && found.length<100;i++){
    if(/^\d+$/.test(q)?i+1===Number(q):sentences.value[i].toLowerCase().includes(q)) found.push(i)
  }
  return found
})
function setTitle(value){title.value=value}
function showError(value){message.value=value}
const studio=ref(),paperTools=ref(),sections=shallowRef([]),sourceRows=shallowRef([]),scope=ref('Paper')
const bridge=shallowRef({highlights:async()=>[],writable:false})
const currentRow=computed(()=>sourceRows.value[index.value])
const sourceName=computed(()=>{
  const row=currentRow.value
  if(!row)return 'Paper practice'
  const name=scope.value==='Paper'?row.section:scope.value
  const label=row.label||(Number.isInteger(row.page)?row.page+1:'')
  return [name,label?'p. '+label:''].filter(Boolean).join(' · ')
})
let paperPosition=0,rememberPaper=()=>{}
const layout=ref(),book=ref(),notebook=ref(),concise=ref(false),notice=ref('')
const mistakes=ref([])
const sound=useKeySounds(options)
const allRows=computed(()=>sections.value.flatMap(s=>s.rows))
// Sentences typed at least once in this paper, by content, so they survive text-extraction changes
// and can sync between computers through a Zotero note.
const doneIds=shallowRef(new Set())
let progressUpdated=0,noteTimer,noteDirty=false
const outlineOpen=computed(()=>options.outline&&!concise.value&&sections.value.length>1)
const outlineItems=computed(()=>{
  const secs=sections.value,done=doneIds.value
  if(!secs.length)return []
  const heads=secs.outline?.length?secs.outline:secs.map((s,i)=>({name:s.name,level:s.level||1,number:s.number||'',section:i}))
  let start=0
  const firsts=secs.map(s=>{const f=start;start+=s.rows.length;return f})
  const counts=secs.map(s=>s.rows.reduce((n,r)=>n+(done.has(fingerprint(r.text))?1:0),0))
  return heads.map((h,i)=>{
    // A parent heading covers the headings below it until the next one at its level.
    let total=0,typed=0,first=null
    for(let j=i;j<heads.length&&(j===i||heads[j].level>h.level);j++){
      const k=heads[j].section
      if(k==null)continue
      total+=secs[k].rows.length;typed+=counts[k]
      if(first==null)first=firsts[k]
    }
    return {...h,key:i,total,typed,first,label:[h.number,h.name].filter(Boolean).join(' ')}
  }).filter(h=>h.total)
})
const activeHeading=computed(()=>{
  const sec=currentRow.value?.sec
  if(sec==null||info.value?.kind==='custom')return -1
  return outlineItems.value.findLast(h=>h.section===sec)?.key??-1
})
// Chapters fold: the one being typed opens by itself, and a click on its arrow overrides that.
const folds=ref({})
const outlineView=computed(()=>{
  const items=outlineItems.value
  if(!items.length)return {rows:[],typed:0,total:0,percent:0}
  const top=Math.min(...items.map(h=>h.level))
  let chapter=null
  const rows=items.map((h,i)=>{
    const parent=h.level<=top
    if(parent)chapter=h.key
    return {...h,depth:Math.min(h.level-top,3),parent,chapter,children:parent&&items[i+1]?.level>h.level}
  })
  const current=rows.find(r=>r.key===activeHeading.value)?.chapter
  const open=c=>folds.value[c]??c===current
  let typed=0,total=0
  for(const r of rows)if(r.parent){typed+=r.typed;total+=r.total}
  return {rows:rows.map(r=>({...r,open:open(r.chapter),current:r.chapter===current})).filter(r=>r.parent||r.open),
    typed,total,percent:total?Math.floor(typed/total*100):0}
})
function toggleChapter(h){folds.value={...folds.value,[h.key]:!h.open}}
function jumpOutline(h){
  if(h.first==null)return
  if(info.value?.kind!=='paper')practiceRows(allRows.value,'Paper',{kind:'paper'})
  go(Math.min(h.first,sentences.value.length-1))
}
function rememberDone(text){
  const id=fingerprint(text)
  if(doneIds.value.has(id))return
  doneIds.value=new Set(doneIds.value).add(id)
  progressUpdated=Date.now()
  noteDirty=true
  clearTimeout(noteTimer)
  noteTimer=setTimeout(syncNote,60000)
}
function progressRecord(){
  const paper=info.value?.kind==='paper'&&target.value
  return {v:1,updated:progressUpdated||Date.now(),done:[...doneIds.value],
    position:paper?{id:fingerprint(target.value),offset:typed.value.length}:null,
    sentences:allRows.value.length,typed:allRows.value.filter(r=>doneIds.value.has(fingerprint(r.text))).length}
}
// Zotero notes sync, so a note per paper carries progress between computers.
async function syncNote(){
  clearTimeout(noteTimer)
  if(!noteDirty||!options.syncNote||!bridge.value.progress?.save||!allRows.value.length)return
  noteDirty=false
  try{await bridge.value.progress.save(progressRecord())}
  catch{noteDirty=true}
}
async function loadProgress(){
  const store=bridge.value.storage
  const local=store?.progress?.()||null
  let remote=null
  if(options.syncNote&&bridge.value.progress?.load){
    try{remote=await bridge.value.progress.load()}catch{}
  }
  const ids=new Set([...(local?.done||[]),...(remote?.done||[])])
  doneIds.value=ids
  progressUpdated=Math.max(local?.updated||0,remote?.updated||0)
  if(remote&&(remote.done||[]).some(id=>!(local?.done||[]).includes(id)))store?.saveProgress?.({...remote,done:[...ids]})
  return remote&&(remote.updated||0)>(local?.updated||0)?remote:null
}
const originalRows=computed(()=>new Map(allRows.value.map(r=>[fingerprint(r.text),r])))
const info=shallowRef(null)
const nextSection=computed(()=>info.value?.kind==='section'?sections.value[info.value.section+1]?.name:null)
const passage=computed(()=>passageKey(bridge.value.library?.key||'',info.value,signature.value))
const signature=computed(()=>fingerprint(sentences.value.join('\n')))
let timer,notifyTimer,dirtyWords=false,starting=false
function flash(text){
  notice.value=text
  clearTimeout(notifyTimer)
  notifyTimer=setTimeout(()=>notice.value='',3000)
}
function saveWords(){
  dirtyWords=true
  savePracticeData()
}
function wrong(offset){
  const ledger=run.value
  ledger.difficult[index.value]=(ledger.difficult[index.value]||0)+1
  if(info.value?.kind==='custom'||!options.collectWrong)return
  if(options.sentenceErrors)workspace.value?.saveEntry(currentRow.value,'mistake')
  const miss=wrongWord(target.value,offset)
  if(!miss||options.ignoreSimple&&simple.has(miss.word))return
  const shared=bridge.value.library?.state(miss.word)
  if(shared?.status==='ignored')return
  const prior=mistakes.value.find(item=>item.word===miss.word)
  if(prior&&shared)Object.assign(prior,shared)
  const row=currentRow.value
  const entry=recordWrong(mistakes.value,miss.word,{id:fingerprint(row.text),page:row.page,key:row.key})
  if(entry){
    if(shared&&!prior)entry.state={...shared.state,due:Date.now(),days:0}
    ledger.errors[miss.word]=(Object.hasOwn(ledger.errors,miss.word)?ledger.errors[miss.word]:0)+1
    bridge.value.library?.rate(entry.word,entry.status,entry.state)
    dirtyWords=true
  }
}
function mistakeContext(item){
  const id=(item.sources?.find(s=>s.pdf===bridge.value.library?.key&&s.id)||item.source)?.id
  if(!id)return
  return originalRows.value.get(id)||sourceRows.value.find(r=>fingerprint(r.text)===id||fingerprint(window.cleanProse(r.text))===id)
}
function practiceMistakes(items,scheduled){
  if(workspace.value)return workspace.value.reviewWords(items,scheduled)
  const cards=items.map(item=>{
    const row=mistakeContext(item)||(item.example?{text:item.example}:null)
    const src=item.sources?.find(s=>s.pdf===bridge.value.library?.key)||item.sources?.[0]
    return {phrase:item.word,context:row?.text||item.word,row,category:'Vocabulary',source:src?.title||title.value,
      pronounce:()=>playWordAudio(item.word),load:!row&&src?()=>example(src):null,
      state:item.state,rate:state=>{
        const shared=bridge.value.library?.state(item.word)
        if(shared&&((shared.state.reviews||0)!==(item.state.reviews||0)||shared.status!=='active'))return false
        item.state=state;saveGlobal(item);return true
      }}
  })
  studio.value.drill(cards,scheduled)
}
function toggleConciseMode(){
  concise.value=!concise.value
  layout.value.hide()
  focus()
  nextTick(()=>positionSentence())
}
function pausePractice(){
  stopAudio()
  closeWordLookup()
}
// Headphones: read the passage aloud from the current sentence; click a sentence to read from there.
// Reading aloud always covers the whole body: a section or highlight scope switches to the paper first.
function listen(){
  if(reading.value)return reader.end(),focus()
  pausePractice()
  const from=target.value
  if(info.value?.kind!=='paper'&&info.value?.kind!=='custom'&&allRows.value.length){
    practiceRows(allRows.value,'Paper',{kind:'paper'},undefined,[...doneIds.value])
    const i=sentences.value.indexOf(from)
    // After the scope change settles (it ends any earlier reading).
    return nextTick(()=>reader.start(i>=0?i:index.value))
  }
  reader.start(index.value)
}
function readFrom(i){reader.start(i)}
watch(readingAt,i=>{if(i>=0)nextTick(()=>document.querySelector('.line.reading')?.scrollIntoView({block:'center',behavior:'smooth'}))})
watch([mask,sentences],()=>reader.end())
function suspendPractice(){
  workspace.value?.suspend()
  reader.end()
  pausePractice()
  savePracticeData()
  syncNote()
}
function contextMenu(e,i){
  pausePractice()
  const row=sourceRows.value[i]
  onContextMenu(e,row,{
    lookup:(node,word)=>onArticleWordClick({currentTarget:node,stopPropagation(){}},word),
    say:playWordAudio,
    play:()=>playSentenceAudio({sentence:row.text,handle:true}),
    favorite:()=>favorite(row),imitate:()=>openWorkspace('Imitate',row),
    add:(word,status)=>addWord(word,row,status),translate:menuTranslation,analyze:()=>analyze(row),
    jump:offset=>{
      go(i)
      run.value.partial=offset>advance(ranges.value,0)
      typed.value=row.text.slice(0,advance(ranges.value,offset));queueSave()
      nextTick(()=>document.querySelector('.current')?.scrollIntoView({block:'center'}))
    },
    cloze:phrase=>studio.value.drill([{row,phrase,context:row.text}]),
    copy:async text=>{
      try{
        if(bridge.value.copy)bridge.value.copy(text)
        else await navigator.clipboard.writeText(text)
        flash('Copied')
      }catch{flash('Could not copy text')}
    },
    openPDF:async()=>{
      try{await bridge.value.openPDF(row.page,row.key)}catch{flash('Could not open the PDF')}
    },focus
  })
}
function connectPaper(api){
  bridge.value=api
  mistakes.value=api.storage?.mistakes()||[]
}

// TypeWords stores section, sentence, word and statistics together.
// The offset also preserves a partially typed word without persisting its text.
function savePracticeData(){
  clearTimeout(timer)
  const storage=bridge.value.storage
  if(!storage)return
  try{
    if(dirtyWords){storage.saveWords(mistakes.value);dirtyWords=false}
    if(starting||!info.value||!target.value||info.value.kind==='custom')return
    const point={run:run.value,total:sentences.value.length,signature:signature.value,info:info.value,index:index.value,id:fingerprint(target.value),key:currentRow.value.key,
      offset:typed.value.length,mask:mask.value,concise:concise.value,
      baseline,recorded,attempts:attempts.value,hits:hits.value,elapsed:elapsed.value}
    point.done=run.value.finished.map(i=>fingerprint(sentences.value[i]||''))
    storage.persist(sourceKey(info.value),point)
    if(info.value.kind==='paper')progressUpdated=Date.now()
    storage.saveProgress?.(progressRecord())
  }catch{flash('Could not save progress locally')}
}
function queueSave(){
  if(starting)return
  clearTimeout(timer)
  timer=setTimeout(savePracticeData,250)
}
watch([typed,index,attempts,mask,concise,info],queueSave,{flush:'post'})
// Natural voices take a few seconds per sentence. Prepare the current and next
// sentence while the reader types, so playback starts at once.
watch(()=>options.voice,voice=>warmUp(voice),{immediate:true})
watch([index,sentences,()=>options.voice,()=>options.articleSoundSpeed,()=>options.articleSound],()=>{
  if(options.articleSound)prepare([target.value,sentences.value[index.value+1]],options.voice,options.articleSoundSpeed)
})
window.addEventListener('pagehide',()=>{savePracticeData();syncNote()})
function practiceRows(items,label,descriptor={kind:'custom'},point,seed){
  if(!items.length)return
  if(!starting)savePracticeData()
  starting=true
  hide()
  if(descriptor.part && !point)descriptor={...descriptor,part:fingerprint(descriptor.part)}
  const saved=point||bridge.value.storage?.point(sourceKey(descriptor))
  const restored=resumeWithCitations(items,saved)
  info.value=descriptor
  scope.value=label
  sourceRows.value=items
  sentences.value=items.map(r=>r.text)
  run.value=restored?.signature===signature.value&&restored.run?restored.run:newRun()
  // The sentence list changed (better extraction, or progress from another computer):
  // keep sentences already typed by matching their content.
  if(!(restored?.signature===signature.value&&restored.run)){
    const ids=new Set(saved?.done||[])
    if(descriptor.kind==='paper'&&(seed||!saved))for(const id of seed||[])ids.add(id)
    sentences.value.forEach((t,i)=>{if(ids.has(fingerprint(t)))run.value.finished.push(i)})
  }
  const full=descriptor.kind==='paper'
  save=full?i=>{paperPosition=i;rememberPaper(i)}:()=>{}
  if(restored){
    attempts.value=restored.attempts
    hits.value=restored.hits
    elapsed.value=restored.elapsed
    mask.value=restored.mask
    concise.value=restored.concise
  }else{
    attempts.value=hits.value=elapsed.value=0
    if(saved&&!run.value.finished.length)flash('Source changed. Starting a fresh sentence.')
  }
  const resumeAt=run.value.finished.length&&!restored?sentences.value.findIndex((_,n)=>!run.value.finished.includes(n)):-1
  go(restored?.index??(resumeAt>=0?resumeAt:full?Math.min(paperPosition,items.length-1):0),false)
  if(restored){
    run.value.partial=!!restored.run?.partial
    if(!restored.run&&restored.recorded&&restored.input===target.value)mark(run.value,index.value,true)
    typed.value=target.value.slice(0,advance(ranges.value,restored.input.length))
    baseline=restored.baseline
    recorded=restored.recorded&&run.value.finished.includes(index.value)
    if(typed.value)nextTick(()=>document.querySelector('.current')?.scrollIntoView({block:'nearest'}))
  }
  starting=false
  queueSave()
}
async function startPractice(text,position=0,remember=()=>{},blocks=[],outline=[]){
  raw=text||''
  paperPosition=position
  rememberPaper=remember
  sections.value=window.parsePaper(raw,blocks,true,outline)
  if(!sections.value.length && blocks.length)sections.value=window.parsePaper(raw,[],true)
  const remote=await loadProgress()
  if(remote?.position&&sections.value.length){
    // Progress saved more recently on another computer.
    const point={signature:'note',index:-1,id:remote.position.id,offset:remote.position.offset||0,
      attempts:0,hits:0,elapsed:0,mask:mask.value,concise:concise.value,baseline:{attempts:0,hits:0,ms:0},recorded:false}
    practiceRows(allRows.value,'Paper',{kind:'paper'},resumeWithCitations(allRows.value,point)?point:null,remote.done)
    return flash('Continuing where you stopped on another computer')
  }
  const storage=bridge.value.storage
  const latest=storage?.load()
  const saved=latest?storage.point(latest):null
  const desc=saved?.info
  if(desc?.kind==='section'){
    const section=sections.value[desc.section]
    if(section && resumeWithCitations(section.rows,saved))return practiceRows(section.rows,section.name,desc,saved)
  }
  if(desc?.kind==='highlights'){
    try{
      const annotations=await bridge.value.highlights()
      let items=window.highlightedRows(annotations,allRows.value,desc.color,desc.expand)
      if(desc.single)items=items.filter(r=>r.key===desc.single && fingerprint(r.text)===desc.part)
      if(resumeWithCitations(items,saved))return practiceRows(items,desc.single?'Highlight':'Highlights',desc,saved)
    }catch{}
  }
  if(desc && desc.kind!=='paper')flash('Saved passage unavailable. Returned to the paper.')
  if(!sections.value.length)return showError('No readable text found. Try highlights, paste a passage using Edit text or use OCR.')
  practiceRows(allRows.value,'Paper',{kind:'paper'},undefined,[...doneIds.value])
}
function chooseSource(mode){paperTools.value.choose(mode,info.value||{})}

function openNotebook(){savePracticeData();notebook.value?.open()}
function study(page){studio.value.open(page)}
let baseline={attempts:0,hits:0,ms:0},recorded=false
function recordCompletion(){
  if(recorded)return
  recorded=true
  if(info.value?.kind!=='custom')rememberDone(target.value)
  if(!mark(run.value,index.value,!run.value.partial))return
  bridge.value.study?.count(dayKey(),{sentences:1,attempts:attempts.value-baseline.attempts,hits:hits.value-baseline.hits,ms:elapsed.value-baseline.ms})
}
defineExpose({pickSection,suspendPractice,configure,stopAudio,setTitle,showError,startPractice,connectPaper,chooseSource})
function focus(){
  if(!document.querySelector('dialog[open]')) input.value?.focus({preventScroll:true})
}
function play(handle=true){
  announced=true
  playSentenceAudio({sentence:target.value,handle,next:sentences.value[index.value+1]})
}
function replay(){play();focus()}
function stopAudio(){reader.end();stop();announced=false;last=0}
function positionSentence(smooth=false){
  const main=document.querySelector('main')
  const row=document.getElementById('target')
  if(!main || !row) return
  const area=main.getBoundingClientRect()
  const rect=row.getBoundingClientRect()
  const offset=Math.max(18,(area.height-rect.height)*.43)
  main.scrollBy({top:rect.top-area.top-offset,behavior:smooth?'smooth':'instant'})
}
function go(i,persist=true,automatic=false){
  if(persist&&i!==index.value){
    if(!done.value)mark(run.value,index.value,false)
    for(let skipped=index.value+1;skipped<i;skipped++)mark(run.value,skipped,false)
  }
  run.value.partial=false
  closeWordLookup()
  revealed.value=false
  const old=document.getElementById('target')?.getBoundingClientRect().top
  stopAudio()
  baseline={attempts:attempts.value,hits:hits.value,ms:elapsed.value}
  recorded=false
  index.value=i
  message.value=''
  typed.value=target.value.slice(0,advance(ranges.value,0));mistake.value='';misses.value={}
  if(!automatic) last=0
  if(persist) save(i)
  if(started || persist || mask.value || options.autoPlayFirstSentence) { started=true; play(mask.value) }
  nextTick(()=>{
    focus()
    const prior=document.querySelector('.prior')
    if(automatic && prior && old!=null){
      document.querySelector('main').scrollBy(0,prior.getBoundingClientRect().top-old)
    }
    positionSentence(automatic)
  })
}
function nextSentence(automatic=false){
  if(final.value){
    if(!done.value)mark(run.value,index.value,false)
    savePracticeData()
    return showReport()
  }
  go(index.value+1,true,automatic)
}
function next(){nextSentence()}
function backspace(){
  const wasDone=done.value
  if(!mistake.value){
    const remaining=del(typed.value,options.ignoreSymbol,ranges.value)
    typed.value=target.value.slice(0,advance(ranges.value,remaining.length))
    misses.value=Object.fromEntries(Object.entries(misses.value).filter(([k])=>k<typed.value.length))
    if(typed.value.length===advance(ranges.value,0)){run.value.partial=false;if(!run.value.finished.includes(index.value))recorded=false}
  }
  mistake.value=''
  if(wasDone) save(index.value)
}
function type(e){
  if(e.isComposing) return
  if(reading.value)reader.end()
  layout.value.hide()
  closeWordLookup()
  revealed.value=false
  const value=e.target.value
  e.target.value=''
  if(!value || done.value) return
  started=true
  if(!announced) play(false)
  const now=performance.now()
  if(last) elapsed.value+=Math.min(10000,now-last)
  last=now
  for(const letter of value.normalize('NFKC').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—−]/g,'-').split('')){
    if(typed.value.length===advance(ranges.value,0) && letter===' ') continue
    const result=onTyping(target.value,typed.value,letter,options,ranges.value)
    attempts.value++
    expected.value=result.expected
    sound(!!result.wrong)
    if(result.wrong && options.stopOnError){mistake.value=result.wrong;wrong(result.offset);break}
    mistake.value=''
    if(result.wrong){
      // Leave the wrong key in place, shown in red, and carry on.
      wrong(result.offset)
      misses.value={...misses.value,[result.offset]:result.wrong}
      typed.value=passWrong(target.value,result.offset,options,ranges.value)
    }else{
      hits.value++
      typed.value=result.input
    }
    if(done.value){
      recordCompletion()
      if(stats.value.complete||final.value){
        if(stats.value.complete&&!run.value.saved&&info.value.kind!=='custom'){
          run.value.id=Date.now()
          const {id}=run.value
          try{bridge.value.library?.report({...stats.value,id,date:id,scope:scope.value,passage:passage.value,dictation:mask.value});run.value.saved=true}
          catch{flash('Could not save report')}
        }
        savePracticeData()
        showReport()
      }else if(options.autoAdvance)nextSentence(true)
      else save(final.value?0:index.value+1)
      return
    }
  }
  nextTick(()=>{
    const caret=document.querySelector('.current .word-end, .current .wait:not(.opacity-0)')
    const main=document.querySelector('main')
    if(!caret) return
    const bounds=main.getBoundingClientRect()
    const rect=caret.getBoundingClientRect()
    if(rect.bottom>bounds.bottom-16 || rect.top<bounds.top+12)
      caret.scrollIntoView({block:'center',behavior:'smooth'})
  })
}
const help=ref(), revealed=ref(false)
const {requested,consent,translated,visible,auto,error,hide,toggle,translate}=useTranslation(target,options)
watch([visible,translated],()=>nextTick(()=>positionSentence()))
function playWordAudio(word){
  playSentenceAudio({sentence:word,handle:true,word:true})
  focus()
}
function onArticleWordClick(e,wordText){
  lookupWord(e,wordText,options.wordSound?playWordAudio:undefined)
  focus()
}
function lookupCurrent(){
  const active=document.querySelector('.current .word-wrap')
  const word=words.value.find(w=>w.current)
  if(active && word) onArticleWordClick({currentTarget:active,stopPropagation(){}},word.word)
}
function toggleDictation(){
  mask.value=!mask.value
  focus()
}
watch(mask,enabled=>{
  revealed.value=false
  closeWordLookup()
  if(enabled && target.value && !speaking.value) play()
})
function showWord(){
  if(mask.value) revealed.value=!revealed.value
  focus()
}
function findSentence(){
  query.value=''
  picker.value.showModal()
}
const shortcuts=[
  ['Alt+Y','Review and notebook',()=>openWorkspace()],
  ['Alt+N','Sentence notebook',()=>openWorkspace('Notebook')],
  ['Alt+I','Imitate this sentence',()=>openWorkspace('Imitate',currentRow.value)],
  ['Alt+U','Vocabulary practice',()=>openWorkspace('Words')],
  ['Alt+Z','Save sentence',()=>favorite(currentRow.value)],
  ['Ctrl+Space','Replay sentence',replay],
  ['Alt+⬅','Previous sentence',()=>{if(index.value)go(index.value-1)}],
  ['Alt+➡','Next sentence',next],
  ['Alt+F','Toggle focus mode',toggleConciseMode],
  ['Alt+M','Library vocabulary',vocabulary],
  ['Alt+Q','Practice queue',showQueue],
  ['Alt+B','Practice report',showReport],
  ['Alt+L','Read aloud',listen],
  ['Alt+R','Retry sentence',()=>go(index.value)],
  ['Alt+D','Toggle dictation',toggleDictation],
  ['Alt+H','Reveal or hide current word',showWord],
  ['Alt+W','Look up current word',lookupCurrent],
  ['Alt+T','Show or hide translation',toggle],
  ['Alt+A','Writing patterns',()=>study('Patterns')],
  ['Alt+C','Cloze current sentence',()=>study('Cloze')],
  ['Alt+V','Review phrases',()=>study('Review')],
  ['Alt+G','Learning statistics',()=>study('Statistics')],
  ['Alt+S','Choose a section or highlights',()=>chooseSource()],
  ['Alt+O','Show or hide the outline',()=>{options.outline=!options.outline;nextTick(()=>positionSentence())}],
  ['Alt+P','Word notebook',openNotebook],
  ['Alt+J','Find a sentence',findSentence],
  ['Alt+E','Edit text',edit],
  ['Alt+K','Keyboard shortcuts',()=>help.value.showModal()],
  ['Escape','Close lookup or stop speech',()=>{if(wordLookupState.visible)closeWordLookup();else if(reading.value)reader.end();else if(speaking.value)stop();else if(concise.value)toggleConciseMode();focus()}]
]
function key(e){
  if(e.isComposing || menuOpen() || document.querySelector('dialog[open]') || !target.value) return
  const shortcut=shortcuts.find(([binding])=>binding===getShortcutKey(e))
  if(shortcut){
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat) shortcut[2]()
    return
  }
  if(e.key==='Backspace' && e.target===input.value){e.preventDefault();backspace();return}

  if(e.metaKey || e.ctrlKey || e.altKey) return
  if(e.key==='Enter' && e.target===input.value){e.preventDefault(); if(done.value) next()}
  if(e.key.length===1 && e.target!==input.value && !(e.key===' ' && e.target.closest('button'))) focus()
  if(e.target===input.value && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault()
}
onMounted(()=>window.addEventListener('keydown',key))
onUnmounted(()=>window.removeEventListener('keydown',key))
function windowText(){return window.paperText(raw,false)}
function edit(){
  stopAudio()
  source.value.value=sentences.value.join('\n')
  editor.value.showModal()
}
function apply(){
  const el=source.value
  const selection=el.value.slice(el.selectionStart,el.selectionEnd).trim()
  const edited=window.splitPaper(window.paperText(selection||el.value,false))
  if(!edited.length) return el.focus()
  editor.value.close()
  practiceRows(edited.map(text=>({text,section:'Custom passage'})),'Custom passage')
}
</script>
<template>
<PracticeLayout ref="layout" :concise="concise" :progress="progress" @exit="toggleConciseMode">
<template #header>
<header class="toolbar">
  <strong class="brand"><img src="icon.svg" alt="">Type Papers</strong>
  <div class="stats" v-if="target" aria-label="This session">
    <span title="Active typing time"><Timer/><b>{{time}}</b></span>
    <span title="Words per minute"><Gauge/><b>{{speed}}</b><small>wpm</small></span>
    <span title="Accuracy"><Crosshair/><b>{{accuracy}}%</b></span>
  </div>
  <nav aria-label="Tools">
    <div class="tool-group" role="group" aria-label="Text">
      <button id="outline-toggle" :class="{selected:options.outline}" :aria-pressed="options.outline" title="Outline (Alt + O)" @click="options.outline=!options.outline;focus()"><PanelLeft/></button>
      <button id="sources" title="Practice from sections and highlights (Alt + S)" @click="chooseSource()"><Layers/></button>
      <button id="focus-mode" title="Focus mode (Alt + F)" @click="toggleConciseMode"><Maximize2/></button>
    </div>
    <div class="tool-group" role="group" aria-label="This sentence">
      <button id="listen" :class="{selected:reading}" :aria-pressed="reading" :title="reading?'Stop reading aloud (Alt + L)':'Read aloud from this sentence (Alt + L)'" :disabled="!target||mask" @click="listen"><Headphones/></button>
      <button v-if="bridge.library" id="notebook" title="Word notebook (Alt + P)" @click="openNotebook"><BookA/></button>
      <button id="edit" title="Edit text" @click="edit"><PencilLine/></button>
    </div>
    <div class="tool-group" role="group" aria-label="Study">
      <button id="study" title="Writing practice (Alt + A)" @click="study('Patterns')"><GraduationCap/></button>
      <button id="mistakes" title="Library vocabulary (Alt + M)" @click="vocabulary"><SpellCheck/></button>
      <button v-if="bridge.library" id="queue" title="Practice queue (Alt + Q)" @click="showQueue"><Library/></button>
      <button id="report" title="Practice report and today's progress (Alt + B)" @click="showReport"><ChartColumn/></button>
    </div>
    <div class="tool-group" role="group" aria-label="Help and settings">
      <button id="theme" :title="dark?'Switch to light theme':'Switch to dark theme'" @click="toggleTheme();focus()"><Sun v-if="dark"/><Moon v-else/></button>
      <button id="keys" title="Keyboard shortcuts (Alt + K)" @click="help.showModal()"><Keyboard/></button>
      <button id="settings-button" title="Practice settings" @click="settings.showModal();stop()"><Settings2/></button>
    </div>
  </nav>
  <div class="track" role="progressbar" aria-label="Completed sentences" :aria-valuenow="stats.completed" :aria-valuemax="stats.total" :title="stats.completed+' of '+stats.total+' sentences completed'"><div :style="{width:progress+'%'}"></div></div>
</header>
</template>
<template #practice>
<div class="practice-body">
<aside v-if="outlineOpen" class="outline" aria-label="Contents">
  <div class="outline-head">
    <div><span>Contents</span><small>{{outlineView.percent}}%</small></div>
    <div class="outline-meter" role="progressbar" aria-label="Sentences typed in this paper" :aria-valuenow="outlineView.typed" :aria-valuemax="outlineView.total"><div :style="{width:outlineView.percent+'%'}"></div></div>
    <small>{{outlineView.typed}} of {{outlineView.total}} sentences typed</small>
  </div>
  <ol>
    <li v-for="h in outlineView.rows" :key="h.key" :class="['depth'+h.depth,{chapter:h.parent,active:h.key===activeHeading,complete:h.typed===h.total,started:h.typed>0,current:h.current&&h.parent}]">
      <button class="outline-link" :aria-current="h.key===activeHeading?'location':null" :title="h.label+' · '+h.typed+' of '+h.total+' sentences typed'" @click="jumpOutline(h);focus()">
        <span class="num">{{h.number}}</span><span class="name">{{h.name}}</span>
        <Check v-if="h.typed===h.total" class="done"/><small v-else-if="h.parent">{{h.typed}}/{{h.total}}</small>
      </button>
      <button v-if="h.children" class="outline-fold" :class="{open:h.open}" :aria-expanded="h.open" :aria-label="(h.open?'Collapse ':'Expand ')+h.label" @click.stop="toggleChapter(h)"><ChevronRight/></button><span v-else-if="h.parent" class="outline-fold" aria-hidden="true"></span>
      <div v-if="h.parent&&h.typed&&h.typed<h.total" class="outline-bar"><div :style="{width:h.typed/h.total*100+'%'}"></div></div>
    </li>
  </ol>
</aside>
<main @scroll="closeWordLookup" @click="focus" :style="{'--size':size+'px'}">
  <div class="typing-article">
    <div class="eyebrow">{{sourceName}}</div>
    <h1>{{title}}</h1>
    <p v-if="message" role="status">{{message}}</p>
    <div v-else class="article-content" :class="{dictation:mask,serif,'reading-mode':reading}">
      <input ref="input" class="mobile-input" id="input" aria-label="Type the current sentence"
        @beforeinput="e=>{if(e.inputType==='deleteContentBackward'){e.preventDefault();backspace()}}" autocomplete="off" spellcheck="false" autocapitalize="off"
        @input="type" @focus="focused=true" @blur="focused=false;last=0"/>
      <article :class="{focused}">
        <div class="section">
          <template v-for="item in paragraphs" :key="item.key">
          <h3 v-if="item.kind==='heading'" class="paper-heading" :class="'level'+Math.min(item.level,4)"><span v-if="item.number" class="num">{{item.number}}</span>{{item.text}}</h3>
          <div v-else-if="!mask||item.ids.includes(index)" class="para">
          <template v-for="id in item.ids" :key="id">
            <div v-if="id===index" class="line sentence" @click="reading&&readFrom(index)" @contextmenu="contextMenu($event,index)" :class="{invalid:mistake,reading:readingAt===id,spoken:readingAt!==id&&spoken.has(id)}" id="target" :aria-label="mask?'Dictation':target">
              <span class="ln" aria-hidden="true" :data-n="id+1"></span>
              <span v-for="(word,i) in words" :key="i" class="word" :class="{current:word.current,autofill:ranges.some(([a,b])=>a<=word.start&&b>word.start)}">
                <span class="word-wrap" :data-start="word.start" title="Look up word" @click.stop="reading?readFrom(index):onArticleWordClick($event,word.word)">
                  <TypingWord :word="word" :is-typing="word.current" :ignore-case="ignoreCase" :dictation="mask && !(revealed && word.current)" :wrong="word.wrong" :misses="word.misses" :attempt="attempts"/>
                  <span v-if="mask && !(revealed && word.current) && word.input.length<word.word.length" class="border-bottom"></span>
                </span>
                <Space v-if="word.nextSpace" :is-wrong="!!word.spaceMiss" :is-wait="word.space" :dictation="mask"/>
              </span>
              <span v-if="visible" class="sentence-translate" role="status" :class="{error}">
                <small v-if="requested!==target">{{requested}} · </small>{{translated||'Translating…'}}
                <button v-if="error" @click="translate(false,requested)">Retry</button>
                <button v-else class="provider" title="Translation options" @click.stop="consent.showModal()">MyMemory · {{auto?'Automatic':'Once'}} ▾</button>
              </span>
            </div>
            <div v-else-if="!mask" v-memo="[id===index-1,typedLines.has(id),sentences[id],readingAt===id,reading,spoken.has(id),options.hideCitations]" role="button" class="line context" :class="{prior:id===index-1,typed:typedLines.has(id),reading:readingAt===id,spoken:readingAt!==id&&spoken.has(id)}" :title="reading?'Read aloud from here':null" @click.stop="reading?readFrom(id):go(id)" @contextmenu="contextMenu($event,id)"><span class="ln" aria-hidden="true" :data-n="id+1"></span><span v-for="w in contextWords(sentences[id]||'')" :key="w.start" :data-start="w.start">{{w.text}}</span></div>
          </template>
          </div>
          </template>
        </div>
      </article>
    </div>
  </div>
</main>
</div>
</template>
<template #footer>
<footer v-if="target">
  <div class="hint" role="status">
    <span v-if="reading&&audioError" class="error">{{audioError}}</span>
    <span v-else-if="reading" class="spoken-hint"><Headphones/>Reading aloud · Sentence {{readingAt+1}} of {{sentences.length}} · Click any sentence to read from there · Esc or start typing to stop</span>
    <span v-else-if="mask && mistake" class="error">Not quite · Type over it, or press Alt + H to see the word</span>
    <span v-else-if="mistake" class="error">Not quite · Type {{expected===' '?'a space':'“'+expected+'”'}} to replace it, or press Backspace</span>
    <span v-else-if="done" class="success"><Check/>{{stats.complete?'Practice complete':run.partial?'Partial sentence':'Correct'}} · Press Enter {{final?'for report':'to continue'}} <CornerDownLeft/></span>
    <span v-else-if="audioError" class="error">{{audioError}}</span>
    <span v-else-if="naturalStatus">{{naturalStatus}}</span>
    <span v-else-if="mask"><Volume2/>Dictation · Ctrl + Space to replay · Alt + H for a hint</span>
    <span v-else><Keyboard/>{{!focused?'Click the passage to type':typed?'Keep typing':'Start typing the first word'}}</span>
  </div>
  <div class="dock">
    <button id="jump" title="Find a sentence" @click="findSentence()"><List/>{{index+1}} <small>/ {{sentences.length}}</small></button>
    <i></i>
    <button id="prev" title="Previous sentence (Alt + Left)" :disabled="!index" @click="go(index-1)"><ChevronLeft/></button>
    <button id="play" :class="{selected:speaking}" title="Replay sentence (Ctrl + Space)" @click="replay"><Volume2/></button>
    <button v-if="speaking&&!reading" title="Stop reading" @click="stop();focus()"><Square/></button>
    <button v-else title="Toggle automatic read-aloud" :aria-pressed="options.articleSound" @click="options.articleSound=!options.articleSound;focus()"><VolumeX v-if="!options.articleSound"/><span v-else class="auto">Auto</span></button>
    <button id="repeat" title="Retry sentence" @click="go(index)"><RotateCcw/></button>
    <button id="lookup" title="Look up current word (Alt + W)" @click.stop="lookupCurrent"><BookOpen/></button>
    <button id="translate" :class="{selected:visible}" :aria-pressed="visible" title="Sentence translation (Alt + T)" @click="toggle();focus()"><Languages/></button>
    <button id="reveal" :disabled="!mask" :class="{selected:mask&&revealed}" :title="mask?'Reveal current word (Alt + H)':'Reveal word (dictation only)'" @click="showWord"><Lightbulb/></button>
    <button id="dictation" :aria-pressed="mask" :class="{selected:mask}" title="Toggle dictation (Alt + D)" @click="toggleDictation"><EyeOff v-if="mask"/><Eye v-else/></button>
    <button id="next" class="primary" title="Next sentence (Alt + Right)" @click="next">{{final?'Report':done?'Next':'Skip'}}<ChevronRight/></button>
  </div>
</footer>
</template>
</PracticeLayout>
<div v-if="notice" class="notice" role="status">{{notice}}</div>
<ArticleList v-if="bridge.library" ref="queue" :library="bridge.library" :section="currentRow?.section" @pause="pausePractice" @focus="focus"/>
<Report :passage="passage" ref="report" :next-section="nextSection" @section="pickSection(nextSection)" :stats="stats" :title="title" :sentences="sentences" :scope="scope" :library="bridge.library" :run="run" :bridge="bridge" @review="openWorkspace('Review')" @pause="pausePractice" @focus="focus" @restart="restart" @dictate="dictatePassage" :dictation="mask" @resume="firstUnfinished" @go="go" @vocab="vocabulary" @next="queue.next()"/>
<dialog ref="analysis" class="study-dialog" @close="focus">
  <h2>Sentence analysis<button title="Close" @click="analysis.close()"><X/></button></h2>
  <div class="example">{{sample}}</div>
  <p>{{sample.split(/\s+/).length}} words · {{pattern?.category||'No matching writing pattern'}}</p>
  <h3 v-if="pattern">{{pattern.pattern}}</h3>
  <button v-if="pattern" class="primary" @click="analysis.close();studio.drill([{phrase:pattern.phrase,context:sample}])">Practice expression</button>
  <p v-if="bridge.library">For grammar analysis, copy this sentence and open Enpuz. Paste it there only if you want to share it.</p>
  <button v-if="bridge.library" @click="grammar">Copy and open Enpuz ↗</button>
</dialog>
<WordNotebook v-if="bridge.library" ref="notebook" :library="bridge.library" :options="options" :example="example" :copy="text=>bridge.copy?bridge.copy(text):navigator.clipboard.writeText(text)" @practice="practiceMistakes" @speak="playWordAudio" @pause="pausePractice" @focus="focus" @flash="flash"/>
<Mistakes ref="book" :library="bridge.library" :example="example" :items="globalWords" :context="mistakeContext" @focus="focus" @pause="pausePractice" @practice="practiceMistakes" @change="saveGlobal" @speak="playWordAudio"/>
<Workspace :audio-error="audioError" v-if="bridge.library?.journal" ref="workspace" :bridge="bridge" :row="currentRow" :rows="sourceRows" :title="title" :example="example" :custom="info?.kind==='custom'" @manage="vocabulary" @pause="pausePractice" @stop="stopAudio" @focus="focus" @flash="flash" @speak="text=>playSentenceAudio({sentence:text,handle:true})"/>
<WritingStudio @review="items=>workspace.reviewNotes(items)" @library="openWorkspace('Patterns')" ref="studio" :rows="sourceRows" :index="index" :bridge="bridge" @pause="stopAudio();closeWordLookup()" @focus="focus" @collect="p=>paperTools.collect(p)"/>
<PaperTools ref="paperTools" :sections="sections" :row="currentRow" :bridge="bridge" @practice="practiceRows" @focus="focus" @pause="stopAudio();closeWordLookup()"/>
<WordLookupPopover @play="playWordAudio"/>
<dialog ref="consent" class="settings" @close="request='';focus()">
  <h2>Translate from English<button title="Close" @click="consent.close()"><X/></button></h2>
  <label>Translate into<select v-model="options.language"><option v-for="(name,id) in languages" :key="id" :value="id">{{name}}</option></select></label>
  <p v-if="request">Send “{{request}}” to MyMemory for online translation? Avoid sharing confidential text.</p><p v-else>MyMemory receives the current sentence online. Choose “As I practice” to also send each new sentence you select in this tab. Avoid sharing confidential text.</p>
  <p>Use the translation button again to stop. Translations are cached only in this tab.</p>
  <div class="buttons"><button id="once" @click="translate(false,request||target)">Translate once</button><button v-if="!request" id="continuous" class="primary" @click="translate(true)">As I practice</button></div>
</dialog>
<dialog ref="help" class="settings" @close="focus">
  <h2>Keyboard shortcuts<button title="Close" @click="help.close()"><X/></button></h2>
  <div v-for="[binding,label] in shortcuts" :key="binding" class="shortcut"><span>{{label}}</span><kbd>{{binding}}</kbd></div>
  <p>Click a word for offline definitions. In dictation, hover to reveal one word or use Alt + H.</p>
</dialog>

<dialog ref="editor" @close="focus">
  <h2>Edit practice text<button title="Close" @click="editor.close()"><X/></button></h2>
  <p>Practice the entire text or select a passage. Changes only apply to this tab.</p>
  <textarea ref="source" id="source" rows="12" spellcheck="false" aria-label="Practice text"></textarea>
  <div class="buttons"><button @click="source.value=windowText()">Full PDF text</button><button class="primary" id="apply" @click="apply">Practice passage</button></div>
</dialog>
<dialog ref="picker" @close="focus">
  <h2>Jump to sentence<button title="Close" @click="picker.close()"><X/></button></h2>
  <label><Search/><input id="search" type="search" autofocus v-model="query" placeholder="Search text or enter a sentence number"></label>
  <div id="list">
    <button v-for="i in results" :key="i" :class="{selected:index===i}" @click="picker.close();go(i)"><small>{{run.finished.includes(i)?'✓ ':run.skipped.includes(i)?'↷ ':''}}{{i+1}}</small>{{sentences[i]}}</button>
    <p v-if="!results.length">No matches</p>
  </div>
</dialog>
<dialog ref="settings" class="settings" @close="focus();positionSentence()">
  <h2>Practice settings<button title="Close" @click="settings.close()"><X/></button></h2>
  <div class="settings-tabs" role="tablist"><button v-for="name in settingTabs" :key="name" role="tab" :aria-selected="settingTab===name" :class="{selected:settingTab===name}" @click="settingTab=name">{{name}}</button></div>
  <div v-show="settingTab==='Typing'" role="tabpanel">
  <h3>Input</h3>
  <label>Advance automatically<input type="checkbox" v-model="options.autoAdvance"></label>
  <label>Stop at a wrong key until it is fixed<input type="checkbox" v-model="options.stopOnError"></label>
  <label>Fill punctuation<input type="checkbox" v-model="options.ignoreSymbol"></label>
  <label>Allow skipped spaces<input type="checkbox" v-model="options.skipSpace"></label>
  <label>Ignore capitalization<input type="checkbox" v-model="ignoreCase"></label>
  <h3>Sounds and mistakes</h3>
  <label>Keyboard sound<input type="checkbox" v-model="options.keyboardSound"></label>
  <label>Incorrect letter sound<input type="checkbox" v-model="options.effectSound"></label>
  <label>Effect volume · {{options.effectVolume}}%<input type="range" min="0" max="100" v-model.number="options.effectVolume"></label>
  <label>Collect mistyped words on this device<input type="checkbox" v-model="options.collectWrong"></label>
  <label>Keep mistake sentences in the local notebook<input type="checkbox" v-model="options.sentenceErrors"></label>
  <label>Exclude common words from mistakes<input type="checkbox" v-model="options.ignoreSimple"></label>
  </div>
  <div v-show="settingTab==='Audio'" role="tabpanel">
  <label>Read aloud in copy mode<input type="checkbox" v-model="options.articleSound"></label>
  <label>Voice<select v-model="options.voice">
    <optgroup label="System voices">
      <option value="">Automatic · English</option>
      <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}</option>
    </optgroup>
    <optgroup label="Natural voices · Kokoro, about 90 MB download once">
      <option v-for="[id,name] in NATURAL_VOICES" :key="id" :value="NATURAL_PREFIX+id">{{name}}</option>
    </optgroup>
  </select></label>
  <p v-if="naturalStatus" role="status">{{naturalStatus}}</p>
  <label>Speed · {{options.articleSoundSpeed}}×<input type="range" min="0.5" max="2" step="0.1" v-model.number="options.articleSoundSpeed"></label>
  <label>Volume · {{options.articleSoundVolume}}%<input type="range" min="0" max="100" v-model.number="options.articleSoundVolume"></label>
  <button @click="speaking?stop():play()" :disabled="!target"><Volume2/>{{speaking?'Stop reading':'Preview current sentence'}}</button>
  <p v-if="audioError" role="status">{{audioError}}</p>
  <h3>Listening</h3>
  <label>Read immediately on opening<input type="checkbox" v-model="options.autoPlayFirstSentence"></label>
  <label>Plays per sentence<select v-model.number="options.repeats"><option v-for="n in 5" :key="n" :value="n">{{n}}</option></select></label>
  <label>Gap · {{options.delay}}s<input type="range" min="0" max="5" step=".25" v-model.number="options.delay"></label>
  <label>Pronounce words on lookup<input type="checkbox" v-model="options.wordSound"></label>
  <label>Word speed · {{options.wordSoundSpeed}}×<input type="range" min=".5" max="2" step=".1" v-model.number="options.wordSoundSpeed"></label>
  <label>Word volume · {{options.wordSoundVolume}}%<input type="range" min="0" max="100" v-model.number="options.wordSoundVolume"></label>
  </div>
  <div v-show="settingTab==='Auto-fill'" role="tabpanel">
  <p>Filled text stays in the sentence. You skip typing it.</p>
  <label>Citations and figure references<input type="checkbox" v-model="options.references"></label>
  <label>Numbers and percentages<input type="checkbox" v-model="options.numbers"></label>
  <label>URLs and DOIs<input type="checkbox" v-model="options.links"></label>
  <label>Simple equations<input type="checkbox" v-model="options.math"></label>
  <label>Uppercase abbreviations<input type="checkbox" v-model="options.abbreviations"></label>
  </div>
  <div v-show="settingTab==='Display'" role="tabpanel">
  <label>Theme<select v-model="options.theme"><option value="system">Match system</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
  <label>Text size · {{size}} px<input type="range" min="16" max="32" v-model.number="size"></label>
  <label>Serif typeface<input type="checkbox" v-model="serif"></label>
  <label>Outline beside the text<input type="checkbox" v-model="options.outline"></label>
  <label>Hide citation markers<input type="checkbox" v-model="options.hideCitations"></label>
  <p>Hides markers such as [12] or (Smith et al., 2020) in the text and skips them while you type. Citations used as part of the sentence, as in "shown in [12]", stay. Read aloud never reads markers.</p>
  <label>Translation language<select v-model="options.language"><option v-for="(name,id) in languages" :value="id" :key="id">{{name}}</option></select></label>
  <label>Dictation<input type="checkbox" v-model="mask"></label>
  <p>Dictation plays each sentence aloud. Press Alt + H to reveal the current word.</p>
  <p>Type Papers uses TypeWords article components under GPLv3.</p>
  </div>
  <div v-show="settingTab==='Data'" role="tabpanel">
  <h3>Sync</h3>
  <label>Save progress in a Zotero note<input type="checkbox" v-model="options.syncNote"></label>
  <p>Type Papers keeps one note per paper, tagged Type Papers Progress, with which sentences you have typed and where you stopped. Zotero sync carries it to your other computers, and the plugin merges it when you open the paper. The note holds sentence fingerprints, not the text. It is written when you pause, finish or close the paper.</p>
  <h3>Backup</h3>
  <p>Type Papers keeps bookmarks, vocabulary, review schedules, history, drafts and settings on this computer only. Export a backup file to keep a copy or move your progress to another computer.</p>
  <div class="buttons backup-buttons">
    <button class="secondary" :disabled="!bridge.backup||backupBusy" @click="backupData('restore')"><Upload/>Restore from file…</button>
    <button class="primary" :disabled="!bridge.backup||backupBusy" @click="backupData('save')"><Download/>Export backup…</button>
  </div>
  <p v-if="backupStatus" role="status" class="backup-status">{{backupStatus}}</p>
  <p v-if="!bridge.backup">Backup is available when Type Papers runs inside Zotero.</p>
  <p>Restoring replaces all Type Papers data on this computer and closes open Type Papers tabs. Your current data is saved in the Zotero profile first. Zotero notes are not part of the backup because Zotero already syncs them. The file can include sentences from your papers, so store it carefully.</p>
  </div>
</dialog>
</template>






