import {resolveWordLookup} from './dictionary.mjs'
let worker,failed=false,next=0
const waiting=new Map()
function fail(){
  failed=true
  worker=null
  for(const {reject} of waiting.values())reject()
  waiting.clear()
}
function ask(words){
  if(!worker){
    worker=new Worker(new URL('gloss-worker.js',document.baseURI))
    worker.onmessage=({data})=>{
      const task=waiting.get(data.id)
      waiting.delete(data.id)
      data.error?task?.reject():task?.resolve(data.entries)
    }
    worker.onerror=fail
  }
  return new Promise((resolve,reject)=>{
    waiting.set(++next,{resolve,reject})
    worker.postMessage({id:next,words})
  })
}
export async function entriesOf(words){
  if(!words.length)return []
  if(!failed)try{return await ask(words)}catch{failed=true}
  // No worker here: use the lookup popover's dictionary instead.
  const out=[]
  for(const word of words)out.push((await resolveWordLookup(word)).data)
  return out
}
