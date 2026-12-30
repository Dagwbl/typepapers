<!-- Adapted from TypeWords TypingArticle.vue (GPL-3.0), 2026-12-20.
     Replaced Nuxt stores, audio and book controls with a local PDF session. -->
<script setup>
import { shallowRef, reactive, watch, toRefs, ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import Workspace from './Workspace.vue'
import {passageKey} from './learning.mjs'
import {Sun,Moon} from 'lucide-vue-next'
import SpeakerLabel from './SpeakerLabel.vue'
import {useReadAloud} from './readAloud.mjs'
import {useTheme} from './theme.mjs'
import {RENAMED} from './palettes.mjs'
import ArticleList from './ArticleList.vue'
import Report from './Report.vue'
import {firstHearing,played,misheard,caughtWords} from './first-hearing.mjs'
import {extractPattern} from './study.mjs'
import {spans,advance,simple,summary,aggregate,mark,newRun,citations,raisedCitations,visibleWords,speakable,dialogueWords,speakerSlots,plain} from './academic.mjs'
import { Library, ChartColumn, Maximize2, Headphones, SpellCheck, GraduationCap, Layers, NotebookPen, BookOpen, Lightbulb, Volume2, Square, PencilLine, RotateCcw, ChevronRight, ChevronLeft, Keyboard, Settings2, BookA, X, EyeOff, Search, Check, CornerDownLeft, PanelLeft, PanelRight, ALargeSmall, Cloud, Play, Pause, AudioLines, Mic, Presentation, Star } from 'lucide-vue-next'
import PracticeLayout from './PracticeLayout.vue'
import WordNotebook from './WordNotebook.vue'
import {onContextMenu,menuOpen} from './menu.js'
import {resumeWithCitations,sourceKey,wrongWord,recordWrong,recordMissed,stripWord,fingerprint,isRow} from './session.mjs'
import WritingStudio from './WritingStudio.vue'
import {dayKey,glance,clock} from './study.mjs'
import PaperTools from './PaperTools.vue'
import WordLookupPopover from './WordLookupPopover.vue'
import {fillDictionary} from './dictionary.mjs'
import {lookupWord,closeWordLookup,wordLookupState} from './useWordLookup'
import {useTranslation} from './translation'
import TranslationText from './TranslationText.vue'
import TranslateButton from './TranslateButton.vue'
import HideButton from './HideButton.vue'
import {cover,setCover,toggleCover,hiddenPart,isLong,giveUpWord} from './hiding.mjs'
import TranslationNote from './TranslationNote.vue'
import {getShortcutKey,commands} from './shortcuts.mjs'
import {provideShortcuts} from './useShortcuts.js'
import {onTyping, del, passWrong, filledBy, contextWordParts, filledBefore, skipWord, previousWord} from './typing.mjs'
import {usePlaySentenceAudio,useKeySounds} from './speech.js'
import {prepare,warmUp} from './natural.js'
import {waitForDictation} from './repeat.mjs'
import {ear,earSetup,connectMicrophone,system,listensItself,startEar,stopEar,expectEar,forgetEar,muteEar,dictation,startDictation,stopDictation} from './ear.js'
import ListenOptions from './ListenOptions.vue'
import {speakPrompt} from './speak-prompt.mjs'
import EarSetup from './EarSetup.vue'
import {isTerm} from './youdao.mjs'
import VoiceInvite from './VoiceInvite.vue'
import {pauseBefore,upcoming} from './passage.mjs'
import Settings from './Settings.vue'
import ReadingPanel from './ReadingPanel.vue'
import {DEFAULTS,loadSettings,addRules,removeRule,readingLayout,sidePanels} from './settings.mjs'
import SegmentedControl from './SegmentedControl.vue'
import Space from './Space.vue'
import MoreMenu from './MoreMenu.vue'
import SentenceNotes from './SentenceNotes.vue'
import {listen as listenTo,follow,tokens,flexible} from './speaking.mjs'
import {judge} from './combo.mjs'
import {minutesLeft} from './keywords.mjs'
import TypingWord from './TypingWord.vue'
const title=ref('Type Papers'), message=ref('Extracting document text…'), sentences=ref([]), index=ref(0)
const input=ref(), picker=ref(), editor=ref(), source=ref(), settings=ref(), query=ref('')
const options=reactive({...DEFAULTS})
const {keyLabel,keyHint,byKey}=provideShortcuts(options)
const {ignoreCase,mask,veil}=toRefs(options)
const covered=computed(()=>cover(options))
const pageLayout=computed(()=>readingLayout(options))
const readingPanel=ref(false)
const {playSentenceAudio,playPassage,stop,speaking,systemSpoke,audioError,voices,naturalStatus,preparingSentence}=usePlaySentenceAudio(options)
// The invitation shows its own download progress, so the footer stays quiet meanwhile.
const invite=ref(), voiceStatus=computed(()=>invite.value?.loading?'':naturalStatus.value||(preparingSentence.value?'Preparing audio…':''))
const reader=useReadAloud({sentences:()=>sentences.value,play:e=>playPassage({...e,pause:i=>pauseBefore(sourceRows.value,i)}),stop})
const {cursor:readingAt,active:reading,running:readingOn,waiting:readingWaits,spoken}=reader
const {dark,toggleTheme}=useTheme(options)
const typed=ref(''), mistake=ref(''), expected=ref(''), misses=ref({})  // misses: sentence offset -> wrong key left in place
let saveOptions=()=>{}, started=false, announced=false
function configure(json,remember){
  try {
    loadSettings(options,JSON.parse(json||'{}'))
  } catch {}
  if(!json?.includes('wordSound'))options.wordSound=options.articleSound
  // Layout 2 (2026-12-21) tightened the reading column; move the old 25 px default to the new one.
  if(json&&!/"layout":[2-9]/.test(json)&&options.size===25)options.size=20
  // Layout 3 (2026-12-22) fits more on the page; move the old 20 px default to the new one.
  if(json&&!/"layout":[3-9]/.test(json)&&options.size===20)options.size=DEFAULTS.size
  // Layout 4 (2026-12-22) made Zotero's own colors the default; move the old default, Slate, to them.
  if(json&&!/"layout":[4-9]/.test(json)&&options.palette==='slate')options.palette=DEFAULTS.palette
  // Layout 5 (2026-12-22) made the Mac's own dictation the default there.
  if(system==='mac'&&json&&!/"layout":[5-9]/.test(json))options.listenWith=DEFAULTS.listenWith
  options.palette=RENAMED[options.palette]||options.palette
  options.layout=DEFAULTS.layout
  saveOptions=remember
}
watch(options,()=>saveOptions(JSON.stringify(options)))
watch(mask,()=>nextTick(()=>positionSentence()))
watch(()=>options.articleSound, enabled=>{if(!enabled) {stop();audioError.value=""} else announced=false})
const attempts=ref(0), hits=ref(0), elapsed=ref(0), focused=ref(false)
let save=()=>{}, raw='', last=0
const target=computed(()=>sentences.value[index.value] || '')
const done=computed(()=>!!target.value && typed.value===target.value)
// Speak: what you say is written into a text field, and the words are compared with the sentence.
// The plugin listens itself, or the computer's own dictation writes there (ear.js).
// The field is never cleared while dictation runs, because dictation may still rewrite it.
// Instead spokenFrom remembers how many words in it belong to earlier sentences.
const saying=ref(false),transcript=ref(''),spokenFrom=ref(0),saidIt=ref(false),voice=ref()
const ready=computed(()=>saying.value?saidIt.value:done.value)
const final=computed(()=>index.value===sentences.value.length-1)
const workspace=ref()
function openWorkspace(name='Review',row){
  savePracticeData()
  workspace.value?.open(name,row)
}
// Typing moves on by itself, so right after a sentence is finished "this sentence" is still the one before.
function patternRow(){
  const i=index.value,before=saying.value?run.value.spoken||[]:run.value.finished
  const untouched=saying.value?!heard.value.said:typed.value.length<=advance(ranges.value,0)
  return sourceRows.value[i&&untouched&&!ready.value&&before.includes(i-1)?i-1:i]
}
// Reading for the main point works on the paper's sections, or on the text you pasted.
const readingSections=computed(()=>info.value?.kind==='custom'?[{name:scope.value,rows:sourceRows.value}]:sections.value)
function checkReading(){if(target.value)openWorkspace('Reading')}
function favorite(row){
  if(info.value?.kind==='custom')return flash('Choose a document sentence to save')
  workspace.value?.saveEntry(row)
}
const queue=ref(),report=ref(),run=ref(newRun()),analysis=ref(),sample=ref('')
const ranges=computed(()=>spans(target.value,options))
watch(()=>options.speakerLabels,()=>{typed.value=target.value.slice(0,advance(ranges.value,typed.value.length))})
const stats=computed(()=>summary(run.value,sentences.value.length,attempts.value,hits.value,elapsed.value))
const progress=computed(()=>100*stats.value.completed/(stats.value.total||1))
const pattern=computed(()=>extractPattern(sample.value))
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
function restart(){
  if(!stats.value.complete&&attempts.value&&!window.confirm('Reset this attempt and start over?'))return
  resetRun()
}
// TypeWords offers dictation of the whole chapter after copying it (DictationChapter).
function dictatePassage(){
  setCover(options,'dictation')
  resetRun()
  flash('Dictation · Listen and type the passage again')
}
function resetRun(){
  run.value=newRun()
  endCombo()
  attempts.value=hits.value=elapsed.value=0
  refreshLive()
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
function addWord(raw,row,status){
  const word=raw.toLowerCase()
  if(!/^[\p{L}][\p{L}'-]{0,71}$/u.test(word)||info.value?.kind==='custom')return flash('Choose a word from a document.')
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
    return (await rowsOf(src.pdf)).find(r=>isRow(r,src.id)||fingerprint(window.cleanProse(r.text))===src.id)?.text
  }catch{return ''}
}
function analyze(row){sample.value=row.text;analysis.value.showModal()}
async function grammar(){
  try{await bridge.value.copy(sample.value);bridge.value.library.grammar()}
  catch{flash('Could not open grammar service')}
}
// The sentence being typed has its own place for a translation. Anything else gets a note beside the pointer.
function menuTranslation(text,at){
  if(text!==target.value)return translateAt(text,at)
  if(!visible.value)toggle()
}


// Show the sentences around the current one as the paper's paragraphs, with headings.
// Each sentence sits on its own line, and paragraphs are separated by a blank line.
const paragraphs=computed(()=>{
  const list=sourceRows.value,i0=index.value,out=[]
  if(!list.length||!sentences.value.length)return out
  const same=(a,b)=>a&&b&&a.para!=null&&a.para===b.para
  const startOf=i=>{while(i>0&&same(list[i-1],list[i]))i--;return i}
  const endOf=i=>{while(i<list.length-1&&same(list[i+1],list[i]))i++;return i}
  let a=startOf(i0),b=endOf(i0)
  // Typewriter mode needs enough text on both sides to fill the page around the typing line.
  const fill=options.typewriter?14:0
  for(let n=0;(n<2||i0-a<fill)&&a>0;n++)a=startOf(a-1)
  for(let n=0;(n<3||b-i0<fill)&&b<list.length-1;n++)b=endOf(b+1)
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
const pastLines=computed(()=>{
  if(!saying.value)return typedLines.value
  const past=new Set([...typedLines.value,...(run.value.spoken||[])])
  if(info.value?.kind!=='custom')sentences.value.forEach((text,i)=>{
    if(spokenIds.value.has(fingerprint(text)))past.add(i)
  })
  return past
})
// In dictation, only sentences completed in this attempt may be exposed, even on a repeat.
const attemptLines=computed(()=>new Set([...run.value.finished,...(saying.value?run.value.spoken||[]:[])]))
const contextDone=id=>mask.value?attemptLines.value.has(id):pastLines.value.has(id)
const missesOf=id=>(saying.value?run.value.unsaid:run.value.misses)?.[id]
// Facts for the notes beside the text.
const sectionNote=computed(()=>{
  const list=sourceRows.value,sec=currentRow.value?.sec
  if(sec==null)return null
  const ids=list.flatMap((r,i)=>r.sec===sec?[i]:[]),left=ids.filter(i=>!typedLines.value.has(i))
  const head=sections.value[sec]
  return {name:head&&head.name!=='Paper'?[head.number,head.name].filter(Boolean).join(' '):'This paper',
    total:ids.length,typed:ids.length-left.length,minutes:minutesLeft(left.map(i=>sentences.value[i]),speed.value,elapsed.value)}
})
const missed=computed(()=>Object.entries(run.value.errors).sort((a,b)=>b[1]-a[1]).slice(0,10))
function inNotebook(word){
  const local=mistakes.value.find(m=>m.word===word)
  return local?.status==='active'&&(!!local.saved||local.errors>=options.notebookThreshold)
}
const speed=computed(()=>elapsed.value>1000?Math.round(hits.value*12000/elapsed.value):0)
// The clock counts seconds. Speed and accuracy rest between updates, so they do not flicker on every key.
const REST=5000,live=ref(glance(0,0,0))
let liveAt=0
function refreshLive(){
  live.value=glance(attempts.value,hits.value,elapsed.value)
  liveAt=elapsed.value
}
// Hidden citations are skipped like auto-filled text, so the caret never stops inside one.
const shownWords=text=>options.hideCitations?visibleWords(text,citations(text),raisedCitations(text)):visibleWords(text)
const speakerMap=computed(()=>options.speakerLabels?speakerSlots(sentences.value):null)
const displayWords=(text,list)=>speakerMap.value?dialogueWords(text,list,speakerMap.value):list
const currentDisplay=computed(()=>displayWords(target.value,words.value))
// Keep the passage layout in dictation, but replace each unfinished context word with a blank.
const contextRanges=computed(()=>{
  const pending=new Map()
  if(!mask.value)return pending
  for(const group of paragraphs.value)if(group.kind==='para')
    for(const id of group.ids)if(id!==index.value&&!contextDone(id))
      pending.set(id,spans(sentences.value[id]||'',options))
  return pending
})
function contextWords(id){return displayWords(sentences.value[id]||'',contextWordParts(shownWords(sentences.value[id]||''),contextRanges.value.has(id)?undefined:missesOf(id),contextRanges.value.get(id)))}
// The next two sentences are listened for as well, unless each sentence is heard first or said again.
const spokenList=text=>{const filled=spans(text,options);return shownWords(text).map(w=>({...w,auto:!!w.raised||filledBy(filled,w)}))}
const caught=ref({})  // how often each word of this sentence was heard; twice is enough
const heardTokens=computed(()=>tokens(transcript.value).slice(spokenFrom.value))
const followed=computed(()=>follow(
  sentences.value.slice(index.value,index.value+(hearsFirst.value||repeating.value?1:3)).map((text,n)=>n?spokenList(text):spokenList(text).map((w,i)=>({...w,got:caught.value[i]>1}))),heardTokens.value))
const heard=computed(()=>saidIt.value?listenTo(spokenList(target.value),tokens(target.value)):followed.value.current)
// Repeat: the plugin reads a sentence, then you say it. Dictation behind the eye button does so too.
const hearsFirst=computed(()=>options.repeatAfter||mask.value)
// The sound wave button: read each sentence aloud first. In Speak that is Repeat, which has its own setting.
const readsFirst=computed(()=>saying.value?'repeatAfter':'articleSound')
const notCaught=computed(()=>run.value.notCaught||[])
const reviewIds=computed(()=>[...new Set([...Object.keys(run.value.unsaid||{}).map(Number),...notCaught.value])].sort((a,b)=>a-b))
const reviewSummary=computed(()=>`${reviewIds.value.length} to review${notCaught.value.length?' · '+notCaught.value.length+' not caught':''}`)
const repeatWordLimit=computed(()=>Math.max(6,3*tokens(speakable(target.value,options)).length))
const words=computed(()=>saying.value&&!reading.value?spokenWords():shownWords(target.value).map(({start,end,word,nextSpace,raised})=>{
  return {start,word,input:typed.value.slice(start,end),type:'word',nextSpace,raised,
    current:!raised && typed.value.length>=start && typed.value.length<=end,space:typed.value.length===end,
    wrong:mistake.value && typed.value.length>=start && typed.value.length<=end ? mistake.value : '',
    misses:Object.fromEntries(Object.entries(misses.value).filter(([k])=>k>=start&&k<end).map(([k,v])=>[k-start,v])),
    spaceMiss:misses.value[end]}
}))
// A spoken word appears whole: said, or red when a later word was heard first.
function spokenWords(){
  const {states,next}=heard.value
  return shownWords(target.value).map(({start,word,nextSpace,raised},i)=>({start,word,type:'word',nextSpace,raised,
    input:states[i]?word:'',current:i===next,space:false,wrong:'',
    misses:states[i]==='missed'?Object.fromEntries(Array.from({length:word.length},(_,k)=>[k,word[k]])):{}}))
}
// The part of the sentence to recall. It hides once the first letter is typed or the first word is said.
const hidden=computed(()=>{
  if(!veil.value||reading.value)return null
  if(!saying.value)return hiddenPart(options.wordsAhead,typed.value.length,advance(ranges.value,0),target.value)
  const at=words.value.find(w=>w.current)?.start
  return at!=null&&heard.value.said?hiddenPart(options.wordsAhead,at,0,target.value):null
})
const hiddenIn=word=>hidden.value&&!word.raised&&!filledIn(word)&&!(revealed.value&&word.current)?[hidden.value[0]-word.start,hidden.value[1]-word.start]:null
// A word is dimmed when nothing but symbols is left of it to type.
const filledIn=word=>filledBy(ranges.value,word)
const dictationHidden=word=>mask.value&&!word.raised&&!filledIn(word)&&!(revealed.value&&word.current)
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
const layout=ref(),notebook=ref(),concise=ref(false),notice=ref('')
const mistakes=ref([])
const sound=useKeySounds(options)
const allRows=computed(()=>sections.value.flatMap(s=>s.rows))
// Sentences typed at least once in this paper, by content, so they survive text-extraction changes
// and can sync between computers through a Zotero note.
const doneIds=shallowRef(new Set())
const spokenIds=shallowRef(new Set())
let progressUpdated=0,noteTimer,noteDirty=false
// Zotero's own sidebar makes this page narrower, so the panels follow the width of the page.
const size=ref('wide'),drawer=ref('')
const queries=['(max-width:820px)','(max-width:1059px)'].map(q=>matchMedia(q))
function fit(){
  size.value=queries[0].matches?'slim':queries[1].matches?'medium':'wide'
  drawer.value=''
  nextTick(()=>positionSentence())
}
fit()
onMounted(()=>queries.forEach(q=>q.addEventListener('change',fit)))
onUnmounted(()=>queries.forEach(q=>q.removeEventListener('change',fit)))
const panels=computed(()=>concise.value?{}:sidePanels(size.value,options,drawer.value,readingPanel.value,sections.value.length>1))
function togglePanel(name){
  const open=!panels.value[name]
  if(size.value==='slim')drawer.value=open?name:''
  else if(size.value==='medium')options.side=open?name:'none'
  else options[name]=open
  if(name==='notes'||size.value!=='wide')readingPanel.value=false
  focus()
  nextTick(()=>positionSentence())
}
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
// Chapters fold in a long outline: the one being typed opens by itself, and a click on its arrow overrides that.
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
  const short=items.length<=24  // a short outline fits without folding
  const open=c=>folds.value[c]??(short||c===current)
  let typed=0,total=0
  for(const r of rows)if(r.parent){typed+=r.typed;total+=r.total}
  return {rows:rows.map(r=>({...r,open:open(r.chapter),current:r.chapter===current})).filter(r=>r.parent||r.open),
    typed,total,percent:total?Math.floor(typed/total*100):0}
})
function toggleChapter(h){folds.value={...folds.value,[h.key]:!h.open}}
function jumpOutline(h){
  if(h.first==null)return
  if(info.value?.kind!=='paper')practiceRows(allRows.value,'Paper',{kind:'paper'},undefined,undefined,{playAudio:false})
  go(Math.min(h.first,sentences.value.length-1),true,false,{waitForNatural:true})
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
function rememberSpoken(lines){
  if(info.value?.kind==='custom')return
  const ids=new Set(spokenIds.value)
  for(const i of lines)if(sentences.value[i])ids.add(fingerprint(sentences.value[i]))
  if(ids.size===spokenIds.value.size)return
  spokenIds.value=ids
  progressUpdated=Date.now()
  noteDirty=true
  clearTimeout(noteTimer)
  noteTimer=setTimeout(syncNote,2000)
}
function progressRecord(){
  const paper=info.value?.kind==='paper'&&target.value
  return {v:1,updated:progressUpdated||Date.now(),done:[...doneIds.value],spoken:[...spokenIds.value],
    position:paper?{id:fingerprint(target.value),offset:typed.value.length}:null,
    sentences:allRows.value.length,typed:allRows.value.filter(r=>doneIds.value.has(fingerprint(r.text))).length}
}
// Zotero notes sync, so a note per paper carries progress between computers.
async function syncNote(){
  clearTimeout(noteTimer)
  if(!noteDirty||!options.syncNote||!bridge.value.progress?.save||!allRows.value.length)return
  noteDirty=false
  try{await bridge.value.progress.save({...progressRecord(),sentenceIDs:allRows.value.map(row=>fingerprint(row.text))})}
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
  // Sentences typed when an earlier version spelled a word in them differently.
  for(const r of allRows.value)if(r.was&&ids.has(fingerprint(r.was)))ids.add(fingerprint(r.text))
  spokenIds.value=new Set([local,remote].flatMap(data=>Array.isArray(data?.spoken)?data.spoken:[]))
  doneIds.value=ids
  progressUpdated=Math.max(local?.updated||0,remote?.updated||0)
  if(remote&&(remote.done||[]).some(id=>!(local?.done||[]).includes(id)))store?.saveProgress?.({...remote,done:[...ids],spoken:[...spokenIds.value]})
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
// Words already counted in this attempt at the current sentence, by offset. go() clears it.
const counted=new Set()
// byHand is false when one input brought several letters at once: the computer's dictation,
// an input method or a paste. Their wrong letters are shown but not recorded as your mistakes.
function wrong(offset,byHand=true,key=''){
  if(hearing)misheard(hearing,target.value,offset,key)
  const ledger=run.value
  ledger.difficult[index.value]=(ledger.difficult[index.value]||0)+1
  if(!byHand||info.value?.kind==='custom'||!options.collectWrong)return
  if(options.sentenceErrors)workspace.value?.saveEntry(currentRow.value,'mistake')
  const miss=wrongWord(target.value,offset)
  if(!miss||options.ignoreSimple&&simple.has(miss.word))return
  const shared=bridge.value.library?.state(miss.word)
  if(shared?.status==='ignored')return
  const prior=mistakes.value.find(item=>item.word===miss.word)
  if(prior&&shared)Object.assign(prior,shared)
  const row=currentRow.value
  const occasion=!counted.has('type:'+miss.offset)
  counted.add('type:'+miss.offset)
  const entry=recordWrong(mistakes.value,miss.word,{id:fingerprint(row.text),page:row.page,key:row.key},Date.now(),occasion)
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
  return originalRows.value.get(id)||allRows.value.find(r=>isRow(r,id))||sourceRows.value.find(r=>fingerprint(r.text)===id||fingerprint(window.cleanProse(r.text))===id)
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
  if(mask.value&&!reading.value)return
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
const readingSpeeds=[.8,1,1.2,1.5,1.8,2]
function nextReadingSpeed(){
  options.articleSoundSpeed=readingSpeeds.find(s=>s>options.articleSoundSpeed+.01)||readingSpeeds[0]
}
// The page stays still while the spoken sentence is comfortably in view, then moves on in one step.
function followReading(){
  const main=document.querySelector('main'), row=document.querySelector('.line.reading')
  if(!main||!row)return
  const area=main.getBoundingClientRect(), rect=row.getBoundingClientRect()
  if(rect.top>=area.top+area.height*.08&&rect.bottom<=area.top+area.height*.8)return
  main.scrollBy({top:rect.top-area.top-area.height*.22,behavior:'smooth'})
}
watch(readingAt,i=>{if(i>=0)nextTick(followReading)})
watch([mask,sentences],()=>reader.end())
// The field for speaking is hidden while reading aloud, so it takes the focus back afterwards.
watch(reading,on=>{if(!on&&saying.value)nextTick(focus)})
function suspendPractice(){
  workspace.value?.suspend()
  reader.end()
  pausePractice()
  savePracticeData()
  syncNote()
}
const skips=text=>options.rules.some(r=>r.on&&r.text===text)
function toggleSkip(text){
  const on=skips(text)
  if(on)removeRule(options,text)
  else addRules(options,text)
  flash(on?'You type “'+text+'” again':'“'+text+'” is filled in from now on. Change it in Settings, Filter.')
}
function contextMenu(e,i){
  pausePractice()
  const row=sourceRows.value[i]
  onContextMenu(e,row,{
    lookup:(node,word)=>onArticleWordClick({currentTarget:node,stopPropagation(){}},word),
    say:playWordAudio,
    play:()=>playSentenceAudio({sentence:row.text,handle:true}),
    favorite:()=>favorite(row),imitate:()=>openWorkspace('Pattern',row),
    add:(word,status)=>addWord(word,row,status),skips,toggleSkip,translate:text=>menuTranslation(text,{x:e.clientX,y:e.clientY}),analyze:()=>analyze(row),
    jump:offset=>{
      go(i)
      run.value.partial=offset>advance(ranges.value,0)
      typed.value=row.text.slice(0,advance(ranges.value,offset));restoreMisses();queueSave()
      nextTick(()=>options.typewriter?holdLine():document.querySelector('.current')?.scrollIntoView({block:'center'}))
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
      try{await bridge.value.openPDF(row.page,row.key)}catch{flash('Could not open the document')}
    },focus
  })
}
function connectPaper(api){
  bridge.value=api
  connectMicrophone(api.microphone)
  setTimeout(fillDictionary,5000)  // after the paper is on screen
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
// Natural voices take a few seconds per sentence. Prepare the current one and
// the next half minute of speech while the reader types, so playback starts at once.
watch(()=>options.voice,voice=>warmUp(voice),{immediate:true})
watch([index,sentences,()=>options.voice,()=>options.articleSoundSpeed,()=>options.articleSound,()=>options.speakerLabels,reading],()=>{
  // Read-aloud prepares its own sentences.
  if(options.articleSound&&!reading.value)prepare([target.value,...nextSentences()].map(t=>t&&speakable(t,options)).filter(Boolean),options.voice,options.articleSoundSpeed,true)
})
window.addEventListener('pagehide',()=>{savePracticeData();syncNote()})
function practiceRows(items,label,descriptor={kind:'custom'},point,seed,{playAudio=true}={}){
  if(!items.length)return
  if(!starting)savePracticeData()
  starting=true
  if(descriptor.part && !point)descriptor={...descriptor,part:fingerprint(descriptor.part)}
  const saved=point||bridge.value.storage?.point(sourceKey(descriptor))
  const restored=resumeWithCitations(items,saved)
  info.value=descriptor
  endCombo()
  scope.value=label
  sourceRows.value=items
  sentences.value=items.map(r=>r.text)
  run.value=restored?.signature===signature.value&&restored.run?restored.run:newRun()
  // Older versions stored spoken attempts only as indices within a matching run.
  if(run.value.spoken?.length)rememberSpoken(run.value.spoken)
  // The sentence list changed (better extraction, or progress from another computer):
  // keep sentences already typed by matching their content.
  if(!(restored?.signature===signature.value&&restored.run)){
    const ids=new Set(saved?.done||[])
    if(descriptor.kind==='paper'&&(seed||!saved))for(const id of seed||[])ids.add(id)
    items.forEach((r,i)=>{if(ids.has(fingerprint(r.text))||r.was&&ids.has(fingerprint(r.was)))run.value.finished.push(i)})
  }
  const full=descriptor.kind==='paper'
  save=full?i=>{paperPosition=i;rememberPaper(i)}:()=>{}
  if(restored){
    attempts.value=restored.attempts
    hits.value=restored.hits
    elapsed.value=restored.elapsed
    if(restored.mask)setCover(options,'dictation')
    else mask.value=false
    concise.value=restored.concise
  }else{
    attempts.value=hits.value=elapsed.value=0
    if(saved&&!run.value.finished.length)flash('Source changed. Starting a fresh sentence.')
  }
  refreshLive()
  const resumeAt=run.value.finished.length&&!restored?sentences.value.findIndex((_,n)=>!run.value.finished.includes(n)):-1
  go(restored?.index??(resumeAt>=0?resumeAt:full?Math.min(paperPosition,items.length-1):0),false,false,{playAudio})
  if(restored){
    run.value.partial=!!restored.run?.partial
    if(!restored.run&&restored.recorded&&restored.input===target.value)mark(run.value,index.value,true)
    typed.value=target.value.slice(0,advance(ranges.value,restored.input.length))
    restoreMisses()
    if(restored.input)hearing=null
    baseline=restored.baseline
    recorded=restored.recorded&&run.value.finished.includes(index.value)
    if(typed.value)nextTick(()=>options.typewriter?holdLine():document.querySelector('.current')?.scrollIntoView({block:'nearest'}))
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
      if(desc.single)items=items.filter(r=>r.key===desc.single && isRow(r,desc.part))
      if(resumeWithCitations(items,saved))return practiceRows(items,desc.single?'Highlight':'Highlights',desc,saved)
    }catch{}
  }
  if(desc && desc.kind!=='paper')flash('Saved passage unavailable. Returned to the paper.')
  if(!sections.value.length)return showError('No readable text found. Try highlights, paste a passage using Edit text or use OCR.')
  practiceRows(allRows.value,'Paper',{kind:'paper'},undefined,[...doneIds.value])
}
function chooseSource(mode){paperTools.value.choose(mode,info.value||{})}

function openNotebook(){savePracticeData();notebook.value?.open()}
// Called from Zotero's sidebar.
function openPanel(name){
  document.querySelectorAll('dialog[open]').forEach(d=>d.close())
  if(name==='report')return showReport()
  savePracticeData()
  notebook.value?.open(name==='review'?'review':'paper')
}
function study(page){studio.value.open(page)}
// The attempt keeps each mistake highlighted after moving on or reopening the paper.
function keepMisses(){
  const all=run.value.misses||={}  // attempts saved by older versions have none
  if(Object.keys(misses.value).length)all[index.value]=misses.value
  else delete all[index.value]
}
function restoreMisses(){
  misses.value=Object.fromEntries(Object.entries(run.value.misses?.[index.value]||{}).filter(([k])=>k<typed.value.length))
}
let baseline={attempts:0,hits:0,ms:0},recorded=false
// Dictation: which words were caught on first hearing. Only while the sentence is hidden from its first letter on.
let hearing=null
const hinted=(offset=typed.value.length)=>hearing?.missed.add(offset)
function recordCompletion(){
  if(recorded)return
  recorded=true
  if(info.value?.kind!=='custom')rememberDone(target.value)
  if(!mark(run.value,index.value,!run.value.partial))return
  bridge.value.study?.count(dayKey(),{sentences:1,attempts:attempts.value-baseline.attempts,hits:hits.value-baseline.hits,ms:elapsed.value-baseline.ms,
    ...(hearing?.plays?caughtWords(target.value,shownWords(target.value),ranges.value,hearing):{})})
}
defineExpose({pickSection,suspendPractice,configure,stopAudio,setTitle,showError,startPractice,connectPaper,chooseSource,openPanel})
function focus(){
  if(saying.value&&macListens()&&(pendingPrompt||cued&&speaking.value))return
  if(!document.querySelector('dialog[open]')) (saying.value&&voice.value||input.value)?.focus({preventScroll:true})
}
// Sentences to have ready while this one is typed: about half a minute of speech, at least two.
function nextSentences(){return upcoming(i=>sentences.value[i],index.value+1,options.articleSoundSpeed)}
function play(handle=true,waitForNatural=false,freshOutput=false){
  announced=true
  if(hearing)played(hearing,typed.value.length)
  playSentenceAudio({sentence:target.value,handle,next:nextSentences(),waitForNatural,freshOutput,
    failed:()=>{if(saying.value)flash(audioError.value||'Playback failed. Try another voice.')}})
}
function replay(){saying.value&&hearsFirst.value?hearFirst():play();focus()}
function stopAudio(){pendingPrompt=null;reader.end();stop();announced=false;last=0}
// Typewriter mode: the line being typed stays at one height and the paper moves under it.
const HOLD=.42
let glide=0,glideTo=null
function letGo(){cancelAnimationFrame(glide);glideTo=null}
function holdLine(smooth=false){
  const main=document.querySelector('main')
  const at=document.querySelector('.current .caret')||[...document.querySelectorAll('.current .word-wrap')].at(-1)
  if(!main||!at)return letGo()
  const area=main.getBoundingClientRect(),rects=at.getClientRects(),rect=rects[rects.length-1]
  if(!rect)return letGo()
  const by=(rect.top+rect.bottom)/2-area.top-area.height*HOLD
  // Letters and spaces differ by a pixel or so. Only a new line moves the page.
  const near=rect.height*.3
  const from=main.scrollTop,to=Math.max(0,Math.min(main.scrollHeight-main.clientHeight,from+by))
  // The next key must not restart a move that already ends at the right place.
  if(smooth&&Math.abs(to-(glideTo??from))<near)return
  letGo()
  if(!smooth||Math.abs(to-from)>area.height||matchMedia('(prefers-reduced-motion:reduce)').matches){main.scrollTop=to;return}
  glideTo=to
  let began
  const step=now=>{
    began??=now
    const t=Math.min(1,(now-began)/220)
    main.scrollTop=from+(to-from)*(1-(1-t)**3)
    if(t<1)glide=requestAnimationFrame(step)
    else glideTo=null
  }
  glide=requestAnimationFrame(step)
}
const keepLine=()=>{if(options.typewriter&&!reading.value)holdLine()}
onMounted(()=>window.addEventListener('resize',keepLine))
onUnmounted(()=>{window.removeEventListener('resize',keepLine);letGo()})
function positionSentence(smooth=false){
  if(options.typewriter)return holdLine(smooth)
  const main=document.querySelector('main')
  const row=document.getElementById('target')
  if(!main || !row) return
  const area=main.getBoundingClientRect()
  const rect=row.getBoundingClientRect()
  const offset=Math.max(18,(area.height-rect.height)*.43)
  main.scrollBy({top:rect.top-area.top-offset,behavior:smooth?'smooth':'instant'})
}
function go(i,persist=true,automatic=false,{playAudio=true,waitForNatural=false}={}){
  counted.clear()
  spokenFrom.value=carry??tokens(transcript.value).length
  carry=null
  caught.value={}
  judged=false
  saidIt.value=false
  clearTimeout(advanceTimer)
  // Sentences passed while speaking are neither typed nor skipped.
  if(persist&&i!==index.value&&!saying.value){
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
  hearing=mask.value&&!saying.value?firstHearing():null
  index.value=i
  message.value=''
  typed.value=target.value.slice(0,advance(ranges.value,0));mistake.value='';misses.value={}
  if(!automatic) last=0
  if(persist) save(i)
  // While you speak, a voice reading the sentence would talk over you, unless you want to hear it first.
  if(playAudio){
    if(saying.value){if(hearsFirst.value)hearFirst()}
    else if(mask.value || started || persist || options.autoPlayFirstSentence) { started=true; play(mask.value,waitForNatural) }
  }
  nextTick(()=>{
    focus()
    const prior=document.querySelector('.prior')
    if(automatic && prior && old!=null){
      document.querySelector('main').scrollBy(0,prior.getBoundingClientRect().top-old)
    }
    positionSentence(automatic||options.typewriter&&persist)
  })
}
function nextSentence(automatic=false){
  if(final.value){
    if(!ready.value)saying.value||mark(run.value,index.value,false)
    savePracticeData()
    return showReport()
  }
  go(index.value+1,true,automatic)
}
function next(){nextSentence()}
function rewindTo(offset){
  const wasDone=done.value
  typed.value=target.value.slice(0,advance(ranges.value,offset))
  misses.value=Object.fromEntries(Object.entries(misses.value).filter(([k])=>k<typed.value.length))
  keepMisses()
  if(typed.value.length===advance(ranges.value,0)){
    run.value.partial=false
    if(!run.value.finished.includes(index.value))recorded=false
  }
  mistake.value=''
  if(wasDone)save(index.value)
}
function backspace(){
  if(mistake.value)mistake.value=''
  else rewindTo(del(typed.value,ranges.value).length)
  if(options.typewriter)nextTick(followCaret)
}
function backOneWord(){
  layout.value.hide()
  closeWordLookup()
  revealed.value=false
  rewindTo(previousWord(target.value,typed.value.length,ranges.value))
  nextTick(followCaret)
}
// The full stop typed out of habit after a sentence that filled it in and moved on.
function endedWith(letter){
  const prior=sentences.value[index.value-1]
  return !!prior&&target.value[typed.value.length]!==letter&&filledBefore(prior,prior.length,letter,spans(prior,options))
}
// Keeps the mistakes after a key, and ends the sentence at its last letter. Returns whether it ended.
function closeKey(){
  keepMisses()
  if(!done.value)return false
  refreshLive()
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
  return true
}
function skipTypingWord(byHand=true){
  layout.value.hide()
  closeWordLookup()
  revealed.value=false
  mistake.value=''
  if(covered.value){
    const word=giveUpWord(target.value,typed.value.length,ranges.value)
    if(word.count){
      const offsets=Object.keys(word.misses)
      attempts.value+=word.count
      sound(true)
      wrong(+offsets[0],byHand&&!veil.value)
      if(hearing)for(const i of offsets)misheard(hearing,target.value,+i,'')
      misses.value={...misses.value,...word.misses}
    }
    typed.value=target.value.slice(0,word.to)
  }else typed.value=skipWord(target.value,typed.value,ranges.value)
  if(closeKey())return true
  nextTick(followCaret)
  return false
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
  const byHand=[...value].length===1
  started=true
  // A voice reading the sentence would give away what you are recalling.
  if(veil.value&&isLong(options.wordsAhead))stop()
  else if(!announced) play(false)
  const now=performance.now()
  if(last) elapsed.value+=Math.min(10000,now-last)
  last=now
  for(const letter of plain(value).split('')){
    if(typed.value.length===advance(ranges.value,0) && (letter===' ' || endedWith(letter))) continue
    const at=typed.value.length,key=target.value[at]
    if(letter===' '&&key!==' '){
      if(ranges.value.some(([,b])=>b===at))continue
      if(covered.value&&options.spaceSkipsWord){
        if(skipTypingWord(byHand))return
        continue
      }
      if(options.stopOnError)continue
    }
    if(covered.value&&key===' '&&letter!==' '&&!options.skipSpace&&!options.stopOnError){
      if(filledBefore(target.value,at,letter,ranges.value))continue
      if(hearing)misheard(hearing,target.value,at,letter)
      attempts.value++
      sound(true)
      continue
    }
    const result=onTyping(target.value,typed.value,letter,options,ranges.value)
    if(result.ignored)continue
    attempts.value++
    expected.value=result.expected
    sound(!!result.wrong)
    if(result.wrong && options.stopOnError){mistake.value=result.wrong;wrong(result.offset,byHand&&!veil.value,letter);break}
    mistake.value=''
    if(result.wrong){
      wrong(result.offset,byHand&&!veil.value,letter)
      misses.value={...misses.value,[result.offset]:result.wrong}
      typed.value=passWrong(target.value,result.offset,options,ranges.value)
    }else{
      hits.value++
      typed.value=result.input
    }
    if(closeKey())return
  }
  if(elapsed.value-liveAt>=REST)refreshLive()
  nextTick(followCaret)
}
let advanceTimer,echoTimer,echo=false,carry=null
// Stars and praise for the sentence just said, and the combo (combo.mjs). It moves only while fresh.
const result=ref(null)
let praised=0,freshTimer
let judged=false  // one result each time a sentence is said
const repeating=ref(false)  // going through the sentences with missed words
// The microphone also hears the plugin's own voice, and dictation writes that down a moment later.
// The Mac's dictation can be stopped for that time, so it is.
const macListens=()=>system==='mac'&&!own.value
watch(()=>speaking.value||reading.value,on=>{
  muteEar(on)
  clearTimeout(echoTimer)
  if(on){
    echo=true
    clearTimeout(advanceTimer)
    if(saying.value&&macListens())stopDictation()
  }else{
    const mac=macListens()
    echoTimer=setTimeout(()=>{echo=false;if(saying.value&&heard.value.said)hearSentence()},mac?0:700)
    const read=cued
    cued=false
    if(!saying.value||pendingPrompt)return
    if(read&&system==='win'&&!own.value)echoUntil=Date.now()+LATE
    if(!mac)return
    // After the sentence was read you start from its beginning; after a single word you go on.
    if(read)clearField()
    focus()
    if(!document.querySelector('dialog[open]')&&document.activeElement===voice.value)dictate()
  }
})
let cued=false
// Windows may write down the end of the plugin's own reading a little later. For this time after a
// reading, words count only once the beginning of the sentence is among them.
const LATE=2500
let echoUntil=0
// Reads the sentence aloud, and then waits for you to say it.
let pendingPrompt=null
let releasing=null
async function hearFirst(){
  if(macListens()){
    // Dictation can still hold the audio output after the stop request.
    // A quick second Next shares the wait, but only the latest prompt can play.
    const request=pendingPrompt={}
    const listening=dictation.state!=='off'
    stopDictation()
    voice.value?.blur()
    if(listening&&!releasing){
      releasing=waitForDictation(bridge.value).finally(()=>{releasing=null})
    }
    if(releasing)await releasing
    if(pendingPrompt!==request)return
    pendingPrompt=null
    if(!saying.value||!hearsFirst.value||reading.value||document.querySelector('dialog[open]'))return
  }
  // Dictation on Windows may still rewrite the field, so there it stays.
  if(own.value||macListens())clearField()
  else spokenFrom.value=tokens(transcript.value).length
  caught.value={}
  saidIt.value=false
  judged=false
  if(!speakable(target.value,options).trim()){
    cued=false
    flash('No readable words after removing labels')
    if(macListens())dictate()
    return
  }
  cued=true
  play(true,false,macListens())
}
function clearField(){
  transcript.value=before=''
  if(voice.value)voice.value.value=''
  spokenFrom.value=0
  if(own.value)forgetEar()
}
// The microphone may first need a download or a permission, so the sentence is read once it is open.
watch(()=>ear.state==='on',on=>{
  if(on&&saying.value&&hearsFirst.value&&!speaking.value&&!heard.value.said&&!document.querySelector('dialog[open]'))hearFirst()
})
// Starts listening. The computer's dictation writes where the cursor is.
const listenOptions=ref()
const own=computed(()=>listensItself(options))
const resting=computed(()=>own.value?['off','failed'].includes(ear.state):dictation.state==='ended')  // Speak is open but nothing listens
watch(own,()=>{if(saying.value)toggleSpeak()})
async function listenBy(engine){
  if(engine===options.listenWith)return
  const wasSpeaking=saying.value
  if(wasSpeaking)toggleSpeak()
  options.listenWith=engine
  await nextTick()
  if(wasSpeaking)toggleSpeak()
}
let lastHeard=0
let before=''  // what was in the field when the plugin began to listen
async function dictate(){
  focus()
  if(own.value){
    before=transcript.value
    stopAudio()
    return startEar({engine:options.listenWith,text:text=>hearText([before,text].filter(Boolean).join(' '),true),expect:nearby.value})
  }
  await nextTick()
  if(!pendingPrompt&&saying.value&&!speaking.value)await startDictation(bridge.value)
}
// The words you may be saying now help the recognizer with technical terms.
const nearby=computed(()=>saying.value?sentences.value.slice(Math.max(0,index.value-1),index.value+3).map(plain):[])
watch(nearby,expectEar)
onUnmounted(()=>{pendingPrompt=null;stopEar()})
function onSpeech(e){
  if(pendingPrompt)return
  lastHeard=Date.now()
  before=e.target.value
  forgetEar()
  hearText(before)
}
function hearText(text,own=false){
  if(!saying.value)return
  if(reading.value)reader.end()
  layout.value.hide()
  closeWordLookup()
  revealed.value=false
  started=true
  transcript.value=text
  const count=tokens(transcript.value).length
  // Deleted words may belong to earlier sentences.
  if(echo||count<spokenFrom.value)spokenFrom.value=count
  if(own)followed.value.current.heard.forEach((yes,i)=>{if(yes)caught.value[i]=(caught.value[i]||0)+1})
  nextTick(()=>{if(voice.value)voice.value.scrollTop=voice.value.scrollHeight;followCaret()})
  if(echo)return
  if(Date.now()<echoUntil){
    if(!followed.value.current.heard.slice(0,3).some(Boolean)){spokenFrom.value=count;return}
    echoUntil=0
  }
  hearSentence()
}
// Moves on when the sentence has been said, taking along words that already belong to the next one.
// Missed words do not hold it up: a pause at the end, or the first words of the next sentence, show that you are done.
const SAID=1000,ENDED=1500,LAST_WORD=2500
function hearSentence(){
  clearTimeout(advanceTimer)
  const last=final.value&&!repeating.value
  if(saidIt.value){if(!last)advanceTimer=setTimeout(moveOn,SAID,1);return}
  const {current,move,missed}=followed.value
  if(current.complete){
    settle([])
    if(!last&&!hearsFirst.value&&!repeating.value)return moveOn(1)
    saidIt.value=true
    if(last)return finishSpeaking()
    advanceTimer=setTimeout(moveOn,SAID,1)
  }else if(hearsFirst.value&&heardTokens.value.length>=repeatWordLimit.value){
    advanceTimer=setTimeout(skipNotCaught,ENDED)
  }else if(move){
    if(missed)settle(missed)
    moveOn(move)
  }else if(current.ended||hearsFirst.value&&current.lastWordPending)advanceTimer=setTimeout(()=>{
    // The words left at the end were heard wrongly, so they count as missed too.
    settle(spokenList(target.value).flatMap((w,i)=>current.states[i]==='said'||w.auto||flexible(w.word)?[]:[i]))
    if(last)finishSpeaking()
    else moveOn(1)
  },current.ended?ENDED:LAST_WORD)
}
function skipNotCaught(){
  if(!saying.value||!hearsFirst.value)return
  const ledger=run.value
  ledger.notCaught||=[]
  if(!ledger.notCaught.includes(index.value))ledger.notCaught.push(index.value)
  savePracticeData()
  if(repeating.value){
    const next=nextUnsaid(false)
    if(next>=0)go(next,true,true)
    else repeating.value=false
  }else if(!final.value)go(index.value+1,true,true)
  flash('Not caught. Saved for review.')
}
// Remembers that the sentence was said, and which words were missed.
function settle(missed){
  const ledger=run.value  // attempts saved by older versions have neither list
  if(ledger.notCaught?.includes(index.value))ledger.notCaught=ledger.notCaught.filter(i=>i!==index.value)
  ledger.spoken||=[]
  ledger.unsaid||={}
  if(!ledger.spoken.includes(index.value))ledger.spoken.push(index.value)
  const list=shownWords(target.value)
  if(missed.length)ledger.unsaid[index.value]=Object.fromEntries(missed.flatMap(i=>Array.from(list[i].word,(c,k)=>[list[i].start+k,c])))
  else delete ledger.unsaid[index.value]
  missed.forEach(i=>missedWord(list[i]))
  reward(missed.length)
  rememberSpoken([index.value])
  savePracticeData()
}
function endCombo(){
  judged=false
  result.value=null
}
function reward(missed){
  if(judged)return
  judged=true
  const {total}=followed.value.current
  result.value={...judge(result.value?.combo||0,Math.max(0,total-missed),total),id:++praised,fresh:true}
  run.value.bestCombo=Math.max(run.value.bestCombo||0,result.value.combo)
  clearTimeout(freshTimer)
  freshTimer=setTimeout(()=>{if(result.value)result.value.fresh=false},1500)
}
// Keeps a word that was not heard for the notebook, once per attempt at the sentence.
function missedWord({word,start}){
  if(info.value?.kind==='custom'||!options.collectWrong||counted.has('say:'+start))return
  counted.add('say:'+start)
  const clean=stripWord(word).toLowerCase()
  if(clean.length<2||!/^[\p{L}][\p{L}'-]*$/u.test(clean)||options.ignoreSimple&&simple.has(clean))return
  if(bridge.value.library?.state(clean)?.status==='ignored')return
  const row=currentRow.value
  if(recordMissed(mistakes.value,clean,{id:fingerprint(row.text),page:row.page,key:row.key}))dirtyWords=true
}
function finishSpeaking(){
  flash('End of the passage'+(reviewIds.value.length?' · '+reviewSummary.value:''))
}
function moveOn(by){
  if(!saying.value)return
  if(repeating.value){
    const next=nextUnsaid()
    if(next<0){repeating.value=false;return flash('No sentences left to review')}
    return go(next,true,true)
  }
  if(hearsFirst.value)return go(index.value+by,true,true)
  carry=spokenFrom.value+followed.value.from
  go(index.value+by,true,true)
  hearSentence()
}
function nextUnsaid(wrap=true){
  const ids=reviewIds.value
  return ids.find(i=>i>index.value)??(wrap?ids[0]:undefined)??-1
}
function repeatMissed(){
  repeating.value=true
  go(nextUnsaid())
}
watch(()=>options.repeatAfter,on=>{
  if(!saying.value)return
  if(!on){
    const interrupted=!!pendingPrompt
    stopAudio()
    if(interrupted&&macListens())dictate()
  }else if(!earSetup.value)hearFirst()
  nextTick(focus)
})
// A click must not take the focus from the field, because that ends dictation.
const keepListening=e=>{if(saying.value&&!reading.value&&!e.button&&e.target!==voice.value)e.preventDefault()}
// The one microphone button: it starts Speak, starts listening again if that stopped, or goes back to typing.
function pressMic(){
  if(saying.value&&resting.value)beginListening()
  else toggleSpeak()
}
function toggleSpeak(){
  stopAudio()
  clearTimeout(advanceTimer)
  saying.value=!saying.value
  repeating.value=false
  endCombo()
  transcript.value=''
  spokenFrom.value=0
  caught.value={}
  saidIt.value=false
  if(!saying.value)stopEar()
  // Windows goes on listening after the field is gone, and would write into the typing instead.
  if(!saying.value&&!own.value&&system==='win'&&Date.now()-lastHeard<4000)bridge.value.dictate?.()
  nextTick(()=>{
    focus()
    positionSentence()
    if(saying.value)beginListening()
  })
}
async function beginListening(){
  if(own.value||!hearsFirst.value)return dictate()
  if(!macListens())await dictate()
  if(saying.value)hearFirst()
}
function followCaret(){
  if(options.typewriter)return holdLine(true)
  const caret=document.querySelector('.current .caret')
  const main=document.querySelector('main')
  if(!caret) return
  const bounds=main.getBoundingClientRect()
  const rect=caret.getBoundingClientRect()
  if(rect.bottom>bounds.bottom-16 || rect.top<bounds.top+12)
    caret.scrollIntoView({block:'center',behavior:'smooth'})
}
const help=ref(), revealed=ref(false)
const prompt=computed(()=>speaking.value?'Listen…':speakPrompt({system,own:own.value,ear,dictation,act:hearsFirst.value?'repeat the sentence':'read the sentence aloud'}))
const {visible,lineOf,note,toggle,choose,allow,retry,retryNote,translateAt,closeNote,scrolled}=useTranslation({sentences,index,options,onScreen:sentencesOnScreen,steady})
// Sentences in view, and a little below, so their translations are ready while you scroll.
function sentencesOnScreen(){
  const page=document.querySelector('main')?.getBoundingClientRect()
  if(!page)return []
  return [...document.querySelectorAll('main .line[data-id]')].filter(el=>{
    const r=el.getBoundingClientRect()
    return !contextRanges.value.has(Number(el.dataset.id))&&r.bottom>page.top&&r.top<page.bottom+page.height*.3
  }).map(el=>Number(el.dataset.id))
}
// Translations change the height of the text. The sentence you are typing, or else the first one in view, keeps its place.
function steady(change){
  const main=document.querySelector('main'),page=main?.getBoundingClientRect()
  const inView=el=>{const r=el?.getBoundingClientRect();return r&&r.bottom>page.top&&r.top<page.bottom}
  const typing=document.getElementById('target')
  const held=main&&(inView(typing)?typing:[...main.querySelectorAll('.line[data-id]')].find(inView))
  const id=held?.dataset.id,before=held?.getBoundingClientRect().top
  change()
  if(held)nextTick(()=>{
    const moved=main.querySelector('.line[data-id="'+id+'"]')?.getBoundingClientRect().top-before
    if(!moved)return
    if(glideTo!=null)holdLine()
    else main.scrollTop+=moved
  })
}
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
  if(word) hinted()
  if(active && word) onArticleWordClick({currentTarget:active,stopPropagation(){}},word.word)
}
function toggleHiding(){
  toggleCover(options)
  focus()
}
watch(saying,on=>{if(on)hearing=null})
watch(covered,way=>{
  if(way!=='dictation')hearing=null
  revealed.value=false
  closeWordLookup()
  if(way==='dictation'){closeNote();if(target.value&&!speaking.value)play()}
})
function showWord(){
  if(covered.value) revealed.value=!revealed.value
  if(revealed.value) hinted()
  focus()
}
// The reading panel takes the place of the notes while it is open.
function toggleReadingPanel(open=!readingPanel.value){
  drawer.value=''
  readingPanel.value=open
  focus()
  nextTick(()=>positionSentence())
}
watch(pageLayout,()=>nextTick(()=>positionSentence()))
function findSentence(){
  query.value=''
  picker.value.showModal()
}
const actions={
  review:()=>openWorkspace(),
  notes:()=>openWorkspace('Notebook'),
  pattern:()=>openWorkspace('Pattern',patternRow()),
  vocabulary:()=>openWorkspace('Words'),
  save:()=>favorite(currentRow.value),
  replay,
  previous:()=>{if(reading.value)return reader.skip(-1);if(index.value)go(index.value-1)},
  next:()=>reading.value?reader.skip(1):next(),
  focus:toggleConciseMode,
  words:openNotebook,
  queue:showQueue,
  report:showReport,
  listen,
  retry:()=>go(index.value),
  hide:toggleHiding,
  speak:pressMic,
  hint:showWord,
  lookup:lookupCurrent,
  translate:toggle,
  writing:()=>study('Patterns'),
  check:checkReading,
  phrases:()=>study('Review'),
  statistics:()=>study('Statistics'),
  source:()=>chooseSource(),
  outline:()=>togglePanel('outline'),
  sentenceNotes:()=>togglePanel('notes'),
  wordNotebook:openNotebook,
  find:findSentence,
  edit,
  help:()=>help.value.showModal(),
  escape:()=>{if(note.open)closeNote();else if(listenOptions.value?.close());else if(wordLookupState.visible)closeWordLookup();else if(drawer.value)drawer.value='';else if(readingPanel.value&&!concise.value)toggleReadingPanel(false);else if(reading.value)reader.end();else if(speaking.value)stop();else if(concise.value)toggleConciseMode();focus()},
  skip:skipTypingWord,
  previousWord:backOneWord
}
// Behind the More button. The rest of the toolbar is for tools used while typing.
const moreTools=computed(()=>[
  ...(bridge.value.library?.journal?[['Check your reading',keyLabel('check'),BookOpen,checkReading]]:[]),
  ['Edit text',keyLabel('edit'),PencilLine,edit],
  null,
  ['Practice report',keyLabel('report'),ChartColumn,showReport],
  ['Writing practice',keyLabel('writing'),GraduationCap,()=>study('Patterns')],
  ...(bridge.value.library?.journal?[['Practice a talk','',Presentation,()=>openWorkspace('Talk')]]:[]),
  ...(bridge.value.library?[['Practice queue',keyLabel('queue'),Library,showQueue]]:[]),
  null,
  ['Keyboard shortcuts',keyLabel('help'),Keyboard,()=>help.value.showModal()]
])
function key(e){
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||menuOpen()||document.querySelector('dialog[open]')||!target.value)return
  const practice=e.target===input.value
  if(!practice&&e.target!==voice.value&&e.target.closest?.('input,textarea,select,[contenteditable]'))return
  const chord=getShortcutKey(e)
  const id=chord==='Escape'?'escape':byKey.value.get(chord)
  if(id){
    if(id==='skip'||id==='previousWord'){
      if(!practice||saying.value||reading.value)return
      if(id==='skip'&&done.value)return
      // At the beginning, let Shift+Tab move focus out of the practice field.
      if(id==='previousWord'&&typed.value.length===advance(ranges.value,0)&&e.key==='Tab'&&e.shiftKey)return
    }
    if((id==='listen'&&mask.value&&!reading.value)||(id==='hint'&&!covered.value))return
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat)actions[id]()
    return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Backspace'&&practice){e.preventDefault();backspace();return}
  if(reading.value && !e.target.closest?.('button,select,[contenteditable]') && (e.target===input.value || !e.target.matches?.('input,textarea'))){
    const act={' ':reader.toggle,ArrowLeft:()=>reader.skip(-1),ArrowRight:()=>reader.skip(1)}[e.key]
    if(act){e.preventDefault();if(!e.repeat)act();return}
  }
  if(e.key==='Enter' && [input.value,voice.value].includes(e.target)){e.preventDefault(); if(ready.value) next()}
  if(e.key.length===1 && ![input.value,voice.value].includes(e.target) && !(e.key===' ' && e.target.closest('button'))) focus()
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
  <div class="brand" :title="title"><svg class="logo" viewBox="0 0 24 24" role="img" aria-label="Type Papers"><rect x="1" y="1" width="22" height="22" rx="6" fill="var(--fill)"/><path d="M6 10V7h10v3M11 7v10m-3 0h6" stroke="#fff" fill="none"/><path stroke="#fff" stroke-opacity=".65" d="M17.5 12v6"/></svg><div class="where"><h1>{{title}}</h1><small v-if="target">{{sourceName}}</small></div></div>
  <nav aria-label="Tools">
    <div class="tool-group" role="group" aria-label="Text">
      <button id="sources" :title="'Practice from sections and highlights'+keyHint('source')" @click="chooseSource()"><Layers/></button>
      <button id="focus-mode" :title="'Focus mode'+keyHint('focus')" @click="toggleConciseMode"><Maximize2/></button>
    </div>
    <div class="tool-group" role="group" aria-label="This sentence">
      <button id="listen" :class="{selected:reading}" :aria-pressed="reading" :title="reading?'Stop reading aloud'+keyHint('listen'):'Read aloud from this sentence'+keyHint('listen')" :disabled="!target||mask" @click="listen"><Headphones/></button>
      <button v-if="bridge.library" id="notebook" :title="'Word notebook'+keyHint('wordNotebook')" @click="openNotebook"><BookA/></button>
    </div>
    <div class="tool-group"><MoreMenu :items="moreTools" @close="focus"/></div>
    <div class="tool-group" role="group" aria-label="Help and settings">
      <button id="reading-layout" :class="{selected:readingPanel}" :aria-pressed="readingPanel" title="Custom layout: text size, spacing, alignment and theme" @click="toggleReadingPanel()"><ALargeSmall/></button>
      <button id="theme" :title="dark?'Switch to light theme':'Switch to dark theme'" @click="toggleTheme();focus()"><Sun v-if="dark"/><Moon v-else/></button>
      <button id="settings-button" title="Settings" @click="settings.open()"><Settings2/></button>
    </div>
  </nav>
  <div class="track" role="progressbar" aria-label="Completed sentences" :aria-valuenow="stats.completed" :aria-valuemax="stats.total" :title="stats.completed+' of '+stats.total+' sentences completed'"><div :style="{width:progress+'%'}"></div></div>
</header>
</template>
<template #practice>
<div class="practice-body">
<aside v-if="panels.outline" class="outline" aria-label="Contents">
  <div class="outline-head">
    <div><span>Contents</span><small>{{outlineView.percent}}%</small></div>
    <div class="outline-meter" role="progressbar" aria-label="Sentences typed in this paper" :aria-valuenow="outlineView.typed" :aria-valuemax="outlineView.total"><div :style="{width:outlineView.percent+'%'}"></div></div>
    <small>{{outlineView.typed}} of {{outlineView.total}} sentences typed</small>
  </div>
  <ol>
    <li v-for="h in outlineView.rows" :key="h.key" :class="['depth'+h.depth,{chapter:h.parent,active:h.key===activeHeading,complete:h.typed===h.total,started:h.typed>0,current:h.current&&h.parent}]">
      <button class="outline-link" :aria-current="h.key===activeHeading?'location':null" :title="h.label+' · '+h.typed+' of '+h.total+' sentences typed'" @click="drawer='';jumpOutline(h);focus()">
        <span class="num">{{h.number}}</span><span class="name">{{h.name}}</span>
        <Check v-if="h.typed===h.total" class="done"/><small v-else-if="h.parent">{{h.typed}}/{{h.total}}</small>
      </button>
      <button v-if="h.children" class="outline-fold" :class="{open:h.open}" :aria-expanded="h.open" :aria-label="(h.open?'Collapse ':'Expand ')+h.label" @click.stop="toggleChapter(h)"><ChevronRight/></button><span v-else-if="h.parent" class="outline-fold" aria-hidden="true"></span>
      <div v-if="h.parent&&h.typed&&h.typed<h.total" class="outline-bar"><div :style="{width:h.typed/h.total*100+'%'}"></div></div>
    </li>
  </ol>
</aside>
<main @scroll="closeWordLookup();scrolled()" @wheel.passive="letGo" @pointerdown="letGo" @mousedown="keepListening" @click="drawer='';focus()" :class="pageLayout.class" :style="pageLayout.style">
  <div class="typing-article">
    <p v-if="message" role="status">{{message}}</p>
    <div v-else class="article-content" :class="{dictation:mask,'reading-mode':reading}">
      <input ref="input" class="mobile-input" id="input" aria-label="Type the current sentence"
        @beforeinput="e=>{if(!e.isComposing&&e.inputType==='deleteContentBackward'){e.preventDefault();backspace()}}" autocomplete="off" spellcheck="false" autocapitalize="off"
        @input="type" @focus="focused=true" @blur="focused=false;last=0"/>
      <article :aria-label="title" :class="{focused}">
        <div class="section">
          <template v-for="item in paragraphs" :key="item.key">
          <h2 v-if="item.kind==='heading'" class="paper-heading" :class="'level'+Math.min(item.level,4)"><span v-if="item.number" class="num">{{item.number}}</span>{{item.text}}</h2>
          <div v-else class="para">
          <template v-for="id in item.ids" :key="id">
            <div v-if="id===index" class="line sentence" :data-id="id" @click="reading&&readFrom(index)" @contextmenu="contextMenu($event,index)" :class="{invalid:mistake,reading:readingAt===id,spoken:readingAt!==id&&spoken.has(id)}" id="target" :aria-label="mask?'Dictation':hidden?'Hidden sentence':target">
              <span class="ln" aria-hidden="true" :data-n="id+1"></span>
              <template v-for="word in currentDisplay" :key="word.start">
                <SpeakerLabel v-if="word.speaker" :speaker="word.speaker"/>
                <span v-else class="word" :class="{current:word.current,raised:word.raised,autofill:filledIn(word)}">
                <span class="word-wrap" :data-start="word.start" title="Look up word" @mouseenter="word.input.length<word.word.length&&hinted(word.start)" @click.stop="reading?readFrom(index):onArticleWordClick($event,word.word)">
                  <TypingWord :word="word" :is-typing="word.current" :ignore-case="ignoreCase" :dictation="dictationHidden(word)" :veil="hiddenIn(word)" :wrong="word.space?'':word.wrong" :misses="word.misses"/>
                </span>
                <Space v-if="word.nextSpace" :wrong="word.space?word.wrong:word.spaceMiss" :is-wait="word.space"/>
                </span>
              </template>
              <TranslationText v-if="lineOf(id)" v-bind="lineOf(id)" :language="options.language" @allow="allow();focus()" @retry="retry();focus()"/>
            </div>
            <div v-else v-memo="[id===index-1,contextDone(id),sentences[id],readingAt===id,reading,spoken.has(id),options.hideCitations,speakerMap,missesOf(id),lineOf(id),contextRanges.get(id)]" role="button" class="line context" :data-id="id" :aria-label="contextRanges.has(id)?'Hidden sentence '+(id+1):null" :class="{prior:id===index-1,typed:contextDone(id),reading:readingAt===id,spoken:readingAt!==id&&spoken.has(id)}" :title="reading?'Read aloud from here':null" @click.stop="reading?readFrom(id):go(id)" @contextmenu="contextRanges.has(id)?$event.preventDefault():contextMenu($event,id)"><span class="ln" aria-hidden="true" :data-n="id+1"></span><template v-for="w in contextWords(id)" :key="w.start"><SpeakerLabel v-if="w.speaker" :speaker="w.speaker"/><span v-else :data-start="w.start" :class="{raised:w.raised}"><span :class="{'masked-context-word':w.underline}" :aria-hidden="w.underline?true:null"><template v-for="(part,n) in w.parts" :key="n"><span v-if="part.missed" class="input-missed">{{part.text===' '?'\u00a0':part.text}}</span><template v-else>{{part.text}}</template></template></span><template v-for="(part,n) in w.gap" :key="n"><span v-if="part.missed" class="input-missed">{{part.text===' '?'\u00a0':part.text}}</span><template v-else>{{part.text}}</template></template></span></template><TranslationText v-if="!contextRanges.has(id)&&lineOf(id)" v-bind="lineOf(id)" :language="options.language" @retry="retry();focus()"/></div>{{' '}}
          </template>
          </div>
          </template>
        </div>
      </article>
    </div>
  </div>
</main>
<ReadingPanel v-if="readingPanel&&!concise" :options="options" @focus="focus" @close="toggleReadingPanel(false)"/>
<SentenceNotes v-else-if="panels.notes&&target" :text="target" :next="sentences[index+1]" :number="index+1" :dictation="mask" :veiled="isLong(options.wordsAhead)&&!!hidden" :in-notebook="inNotebook"
  :can-save="!!bridge.library&&info?.kind!=='custom'" :section="sectionNote" :missed="missed"
  @lookup="onArticleWordClick" @add="word=>{addWord(word,currentRow,'active');focus()}" @imitate="openWorkspace('Pattern',currentRow)"/>
<VoiceInvite ref="invite" :options="options" :speaking="speaking" :system-spoke="systemSpoke" :concise="concise" @stop="stop()" @focus="focus" @settings="settings.open('speech')"/>
</div>
<div v-if="saying&&target" v-show="!reading" class="speak-bar" :class="{ready}" @mousedown="keepListening">
  <ListenOptions ref="listenOptions" :engine="options.listenWith" @choose="listenBy"/>
  <label class="speak-repeat" title="Hear each sentence, then say it. When off, nothing is read aloud.">Repeat<input type="checkbox" class="switch" role="switch" v-model="options.repeatAfter"></label>
  <EarSetup v-if="earSetup" :bridge="bridge" @system="listenBy('system')"/>
  <div v-show="!earSetup" class="speak-field">
    <span aria-hidden="true">{{transcript||prompt}}</span>
    <textarea ref="voice" id="speak-input" :value="transcript" aria-label="What was heard" :placeholder="prompt"
      autocomplete="off" spellcheck="false" @input="onSpeech" @focus="focused=true" @blur="focused=false"></textarea>
  </div>
  <component :is="reviewIds.length?'button':'span'" :id="reviewIds.length?'repeat-missed':null" class="speak-tally" :class="{selected:reviewIds.length&&repeating}" @click="reviewIds.length&&repeatMissed()"
    :title="'Words said in this sentence'+(reviewIds.length?'. '+reviewSummary+'. Click to review.':'')">
    <em v-if="reviewIds.length" :aria-label="reviewSummary">{{reviewIds.length}}</em><span class="speak-count"><b>{{heard.said}}</b> / {{heard.total}}</span>
  </component>
  <button :title="'Back to typing'+keyHint('speak')" aria-label="Back to typing" @click="toggleSpeak"><X/></button>
</div>
</template>
<template #footer>
<footer v-if="target" @mousedown="keepListening">
  <div class="footer-left">
    <button v-if="!concise" id="outline-toggle" :class="{selected:panels.outline}" :aria-pressed="!!panels.outline" :title="'Outline'+keyHint('outline')" @click="togglePanel('outline')"><PanelLeft/></button>
  <div class="hint" role="status">
    <span v-if="reading&&audioError" class="error">{{audioError}}</span>
    <template v-else-if="reading"><span v-if="readingOn&&(voiceStatus||readingWaits)">{{voiceStatus||'Preparing audio…'}}</span></template>
    <template v-else-if="saying">
      <span v-if="audioError" class="error">{{audioError}}</span>
      <span v-else-if="voiceStatus">{{voiceStatus}}</span>
      <span v-else-if="ready&&final" class="success"><Check/>All words said · Press Enter for report <CornerDownLeft/></span>
      <span v-else-if="result" :key="result.id" class="praise" :class="{fresh:result.fresh}" role="img" :aria-label="`${result.stars} of 3 stars. ${result.word}. Combo ${result.combo}`"
        :title="'Best combo in this passage: '+run.bestCombo" :style="{'--letter':result.color,'--edge':result.edge}">
        <span class="stars"><Star v-for="n in 3" :key="n" :class="{won:n<=result.stars}" :style="{'--i':n}"/></span>
        <strong><span v-for="(c,i) in result.word" :key="i" :data-text="c" :style="{'--i':i}">{{c}}</span>
          <template v-if="result.party&&result.fresh"><Star v-for="n in 12" :key="n" class="spark" :style="{'--turn':n/12+'turn','--far':n%2?'64px':'46px','--tint':['#ffc83d','#ff4d8d','#2f9bf4','#22b573'][n%4]}"/></template></strong>
        <em v-if="result.combo>1" :data-text="'×'+result.combo">×{{result.combo}}</em>
      </span>
    </template>
    <span v-else-if="covered && mistake" class="error">Not quite · Type over it{{keyLabel('hint')?', or press '+keyLabel('hint')+' to see the word':''}}</span>
    <span v-else-if="mistake" class="error">Not quite · Type {{expected===' '?'a space':'“'+expected+'”'}} to replace it, or press Backspace</span>
    <span v-else-if="done" class="success"><Check/>{{stats.complete?'Practice complete':run.partial?'Partial sentence':'Correct'}} · Press Enter {{final?'for report':'to continue'}} <CornerDownLeft/></span>
    <span v-else-if="audioError" class="error">{{audioError}}</span>
    <span v-else-if="voiceStatus">{{voiceStatus}}</span>
    <span v-else-if="mask"><Volume2/>Dictation{{keyLabel('hint')?' · '+keyLabel('hint')+' for a hint':''}}</span>
    <span v-else-if="hidden"><EyeOff/>Memory{{keyLabel('skip')?' · '+keyLabel('skip')+' to skip a word':''}}</span>
    <span v-else-if="!focused||!typed"><Keyboard/>{{focused?'Start typing the first word':'Click the passage to type'}}</span>
  </div>
  </div>
  <div class="dock">
    <div class="mover" role="group" aria-label="Move between sentences">
      <button v-if="reading" id="reading-prev" title="Previous sentence (Left arrow)" :disabled="!readingAt" @click="reader.skip(-1);focus()"><ChevronLeft/></button>
      <button v-else id="prev" :title="'Previous sentence'+keyHint('previous')" :disabled="!index" @click="go(index-1)"><ChevronLeft/></button>
      <button id="jump" :title="'Find a sentence'+keyHint('find')" @click="findSentence()">{{(reading?readingAt:index)+1}} <small>/ {{sentences.length}}</small></button>
      <button v-if="reading" id="reading-next" title="Next sentence (Right arrow)" :disabled="readingAt+1>=sentences.length" @click="reader.skip(1);focus()"><ChevronRight/></button>
      <button v-else id="next" :class="{primary:ready}" :title="(final?'Practice report':ready?'Next sentence':'Skip to the next sentence')+keyHint('next')" @click="next"><ChartColumn v-if="final"/><ChevronRight v-else/></button>
    </div>
    <div v-if="reading" class="tool-group" role="group" aria-label="Read aloud">
      <button id="reading-toggle" class="selected" :title="readingOn?'Pause (Space)':'Continue (Space)'" @click="reader.toggle();focus()"><Pause v-if="readingOn"/><Play v-else/></button>
      <button id="reading-speed" title="Reading speed" @click="nextReadingSpeed();focus()">{{options.articleSoundSpeed}}×</button>
      <button id="reading-stop" title="Stop reading aloud (Esc)" @click="reader.end();focus()"><X/></button>
    </div>
    <template v-else>
    <div class="tool-group" role="group" aria-label="Listen">
      <button v-if="speaking" id="play" class="selected" title="Stop the voice (Esc)" @click="stop();focus()"><Square fill="currentColor"/></button>
      <button v-else id="play" :title="'Hear this sentence'+keyHint('replay')" @click="replay"><Volume2/></button>
      <button id="auto-read" :class="{selected:options[readsFirst]}" :title="saying?'Repeat: hear each sentence, then say it':'Read each sentence aloud when you start it'" :aria-pressed="options[readsFirst]" @click="options[readsFirst]=!options[readsFirst];focus()"><AudioLines/></button>
    </div>
    <div class="tool-group" role="group" aria-label="This sentence">
    <button id="repeat" :title="'Retry sentence'+keyHint('retry')" @click="go(index)"><RotateCcw/></button>
    <TranslateButton :on="visible" :options="options" @toggle="toggle();focus()" @choose="choose" @close="focus"/>
    <HideButton :way="covered" :ahead="options.wordsAhead" @toggle="toggleHiding" @choose="way=>setCover(options,way)" @ahead="n=>options.wordsAhead=n" @close="focus"/>
    <button id="speak" :aria-pressed="saying" :class="{selected:saying&&!resting,mic:1,live:saying&&ear.state==='on'}" :style="{'--level':ear.level.toFixed(2)}" :title="!saying?'Speak instead of typing'+keyHint('speak'):resting?'Listen again'+keyHint('speak'):'Stop and go back to typing'+keyHint('speak')" @click="pressMic"><Mic/></button>
    <button id="reveal" :disabled="!covered" :class="{selected:revealed}" :title="'Reveal current word'+keyHint('hint')" @click="showWord"><Lightbulb/></button>
    </div>
    </template>
  </div>
  <div class="footer-right">
    <button id="stats" class="stats" :title="'Active typing time, words per minute and accuracy. Click for the practice report'+keyHint('report')" @click="showReport">
      <span class="stat-time"><b>{{clock(elapsed)}}</b></span>
      <span class="stat-speed"><b>{{live.speed}}</b> wpm</span>
      <span class="stat-accuracy"><b>{{live.accuracy}}</b>% <i>accuracy</i></span>
    </button>
    <button v-if="!concise" id="notes-toggle" :class="{selected:panels.notes}" :aria-pressed="!!panels.notes" :title="'Sentence notes'+keyHint('sentenceNotes')" @click="togglePanel('notes')"><PanelRight/></button>
  </div>
</footer>
</template>
</PracticeLayout>
<div v-if="notice" class="notice" role="status">{{notice}}</div>
<ArticleList v-if="bridge.library" ref="queue" :library="bridge.library" :section="currentRow?.section" @pause="pausePractice" @focus="focus"/>
<Report :passage="passage" ref="report" :next-section="nextSection" @section="pickSection(nextSection)" :stats="stats" :title="title" :sentences="sentences" :scope="scope" :library="bridge.library" :run="run" :bridge="bridge" @review="openWorkspace('Review')" @pause="pausePractice" @focus="focus" @restart="restart" @dictate="dictatePassage" :dictation="mask" @resume="firstUnfinished" @go="go" @vocab="openNotebook" @next="queue.next()"/>
<dialog ref="analysis" class="study-dialog" @close="focus">
  <h2>Sentence analysis<button title="Close" @click="analysis.close()"><X/></button></h2>
  <div class="example">{{sample}}</div>
  <p>{{sample.split(/\s+/).length}} words · {{pattern?.category||'No matching writing pattern'}}</p>
  <h3 v-if="pattern">{{pattern.pattern}}</h3>
  <button v-if="pattern" class="primary" @click="analysis.close();studio.drill([{phrase:pattern.phrase,context:sample}])">Practice expression</button>
  <p v-if="bridge.library">For grammar analysis, copy this sentence and open Enpuz. Paste it there only if you want to share it.</p>
  <button v-if="bridge.library" @click="grammar">Copy and open Enpuz ↗</button>
</dialog>
<WordNotebook v-if="bridge.library" ref="notebook" :library="bridge.library" :options="options" :example="example" :copy="text=>bridge.copy?bridge.copy(text):navigator.clipboard.writeText(text)" @practice="practiceMistakes" @speak="playWordAudio" @pause="pausePractice" @focus="focus" @flash="flash" @settings="settings.open('words')"/>
<Workspace @settings="settings.open('words')" :audio-error="audioError" v-if="bridge.library?.journal" ref="workspace" :bridge="bridge" :row="currentRow" :passages="readingSections" :rows="sourceRows" :title="title" :example="example" :custom="info?.kind==='custom'" @manage="openNotebook" :options="options" :speaking="saying" @pause="pausePractice" @stop="stopAudio" @focus="focus" @flash="flash" @speak="text=>playSentenceAudio({sentence:text,handle:true,word:isTerm(text)})"/>
<WritingStudio @review="items=>workspace.reviewNotes(items)" @library="openWorkspace('Patterns')" ref="studio" :rows="sourceRows" :index="index" :bridge="bridge" @pause="stopAudio();closeWordLookup()" @focus="focus" @collect="p=>paperTools.collect(p)"/>
<PaperTools ref="paperTools" :sections="sections" :row="currentRow" :bridge="bridge" @practice="practiceRows" @focus="focus" @pause="stopAudio();closeWordLookup()"/>
<WordLookupPopover @play="playWordAudio"/>
<TranslationNote v-if="note.open" :note="note" :language="options.language" @allow="allow();focus()" @retry="retryNote();focus()"/>
<dialog ref="help" class="settings" @close="focus">
  <h2>Keyboard shortcuts<button title="Close" @click="help.close()"><X/></button></h2>
  <button class="selected" @click="help.close();settings.open('shortcuts')">Customize shortcuts</button>
  <div v-for="[id,label] in commands" :key="id" class="shortcut"><span>{{label}}</span><kbd>{{keyLabel(id)||'Off'}}</kbd></div>
  <div class="shortcut"><span>Close lookup or stop speech</span><kbd>Esc</kbd></div>
  <p>Click a word for offline definitions. In dictation, hover to reveal one word.</p>
</dialog>

<dialog ref="editor" @close="focus">
  <h2>Edit practice text<button title="Close" @click="editor.close()"><X/></button></h2>
  <p>Practice the entire text or select a passage. Changes only apply to this tab.</p>
  <textarea ref="source" id="source" rows="12" spellcheck="false" aria-label="Practice text"></textarea>
  <div class="buttons"><button @click="source.value=windowText()">Full document text</button><button class="primary" id="apply" @click="apply">Practice passage</button></div>
</dialog>
<dialog ref="picker" @close="focus">
  <h2>Jump to sentence<button title="Close" @click="picker.close()"><X/></button></h2>
  <label><Search/><input id="search" type="search" autofocus v-model="query" placeholder="Search text or enter a sentence number"></label>
  <div id="list">
    <button v-for="i in results" :key="i" :class="{selected:index===i}" @click="picker.close();go(i)"><small>{{run.finished.includes(i)?'✓ ':run.skipped.includes(i)?'↷ ':''}}{{i+1}}</small>{{sentences[i]}}</button>
    <p v-if="!results.length">No matches</p>
  </div>
</dialog>
<Settings ref="settings" :options="options" :voices="voices" :voice-status="naturalStatus" :audio-error="audioError" :speaking="speaking" :can-listen="!!target" :sentences="sentences"
  :backup="bridge.backup" :about="bridge.about" :before-backup="savePracticeData" @open="stop()" @reading="toggleReadingPanel(true)" @listen="play()" @stop="stop()" @close="focus();positionSentence()"/>
</template>
