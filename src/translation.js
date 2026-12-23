// Online translation through MyMemory. The button is a switch. While it is on, translations stand under the
// sentence you are typing, or under every sentence on screen (options.translateAll).
// Right-clicking a word, a selection or another sentence opens a small note instead.
import {ref,reactive,computed,watch,nextTick,onMounted,onUnmounted} from 'vue'
import {uncited} from './academic.mjs'
import {createTranslator} from './translator.mjs'

const AT_ONCE=2  // requests
const WAITING=Object.freeze({state:'wait',text:''})
export function useTranslation({sentences,index,options,onScreen,steady}){
  const visible=ref(false)
  const lines=reactive({})  // sentence -> {state,text}. state: ask, wait, done or error
  const note=reactive({open:false,source:'',x:0,y:0,state:'',text:''})  // next to the pointer
  const {find,peek}=createTranslator()
  const all=computed(()=>visible.value&&options.translateAll&&options.translateOnline)
  // Hidden citation markers are not sent, so they do not come back in the translation.
  const sent=text=>options.hideCitations?uncited(text)||text:text
  const ready=i=>peek(sent(sentences.value[i]),options.language)
  const problem=e=>({tooLong:'Too long for MyMemory.',dailyLimit:'MyMemory’s free limit for today is used up. Try again tomorrow.'}[e.message]||'No translation. Check your connection, or try again later.')
  // What a sentence shows. In All sentences, a line waits empty so that its translation does not move the page.
  const lineOf=i=>!visible.value?null:i===index.value||all.value?lines[i]||WAITING:null

  let turn=0,running=0,queue=[]
  function clear(){turn++;queue=[];for(const i of Object.keys(lines))delete lines[i]}
  function set(i,value){steady(()=>{lines[i]=value})}
  async function work(id){
    while(id===turn&&queue.length){
      const i=queue.shift()
      if(lines[i]?.state==='done')continue
      try{
        const text=await find(sent(sentences.value[i]),options.language)
        if(id===turn)set(i,{state:'done',text})
      }catch(e){
        if(id!==turn)return
        // One message is enough: a missing connection or a used-up limit stops the rest until Retry.
        if(e.message!=='tooLong')queue=[]
        set(i,{state:'error',text:problem(e)})
      }
    }
  }
  function run(){
    const id=turn
    for(;running<AT_ONCE&&queue.length;running++)work(id).finally(()=>{running--;if(queue.length)run()})
  }
  // The current sentence first, then the next one (fetched early, so it is there when you reach it), then the rest.
  function show(){
    if(!visible.value||!sentences.value.length)return
    const at=index.value
    if(!options.translateOnline){lines[at]={state:'ask',text:''};return}
    if(lines[at]?.state==='ask')delete lines[at]
    if(Object.values(lines).some(l=>l.state==='error'&&!l.text.startsWith('Too long')))return
    const wanted=[at,at+1,...all.value?onScreen():[]].filter(i=>i<sentences.value.length&&!['done','error'].includes(lines[i]?.state))
    queue=[]
    for(const i of new Set(wanted)){
      const text=ready(i)
      if(text)lines[i]={state:'done',text}
      else queue.push(i)
    }
    run()
  }
  // Sentences you only pass on the way to another one are not sent.
  let timer
  function soon(wait=250){clearTimeout(timer);timer=setTimeout(show,wait)}
  function forgetProblems(){for(const [i,l] of Object.entries(lines))if(l.state==='error')delete lines[i]}
  function retry(){forgetProblems();show()}
  function toggle(){
    steady(()=>{visible.value=!visible.value})
    if(visible.value)nextTick(retry)
    else{clearTimeout(timer);turn++;queue=[]}
  }
  function choose(everything){
    steady(()=>{options.translateAll=everything;visible.value=true})
    nextTick(retry)
  }

  let noted=0
  async function fillNote(){
    const id=++noted,text=sent(note.source),wanted=()=>id===noted&&note.open
    if(!options.translateOnline)return Object.assign(note,{state:'ask',text:''})
    Object.assign(note,{state:'wait',text:''})
    let result
    try{result={state:'done',text:await find(text,options.language)}}
    catch(e){result={state:'error',text:problem(e)}}
    if(wanted())Object.assign(note,result)
  }
  function translateAt(text,at){Object.assign(note,{open:true,source:text,...at});fillNote()}
  function closeNote(){noted++;note.open=false}
  // Asked once. The answer is kept with the settings.
  function allow(){
    steady(()=>{options.translateOnline=true})
    if(note.open)fillNote()
    nextTick(show)
  }
  watch(index,i=>{
    closeNote()
    if(!visible.value)return
    forgetProblems()
    const text=options.translateOnline&&sentences.value[i]&&ready(i)
    if(text)lines[i]={state:'done',text}
    else if(!options.translateOnline)show()
    soon()
  },{flush:'sync'})
  watch(sentences,()=>{closeNote();clear();soon()})
  watch(()=>[options.language,options.hideCitations],()=>{closeNote();clear();show()})
  const outside=e=>{if(note.open&&!e.target.closest?.('.translation-note'))closeNote()}
  onMounted(()=>document.addEventListener('pointerdown',outside))
  onUnmounted(()=>document.removeEventListener('pointerdown',outside))
  return {visible,lineOf,note,toggle,choose,allow,retry,retryNote:fillNote,translateAt,closeNote,scrolled:()=>{closeNote();if(all.value)soon(200)}}
}
