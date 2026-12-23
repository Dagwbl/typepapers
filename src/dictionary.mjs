// Adapted from TypeWords core/utils/wordLookup.ts (GPL-3.0), 2026-12-20.
// Resolve punctuation and inflections with the plugin's dictionary worker (addon/content/dictionary-worker.js).
export function stripWordPunctuation(word) {
  return word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g,'')
}
// Asks the worker that create() starts. The answer is {entries, late}, or null when the worker is broken.
// late: letters whose full list is not on this computer yet, so their missing words may still exist.
export function asker(create){
  const waiting=new Map()
  let worker=null,next=0,broken=false
  const stop=()=>{
    for(const done of waiting.values())done(null)
    waiting.clear()
    worker?.terminate()
    worker=null
  }
  const fail=()=>{broken=true;stop();return null}
  const post=message=>{
    if(!worker){
      worker=create()
      worker.onmessage=({data})=>{waiting.get(data.id)?.(data.entries?data:null);waiting.delete(data.id)}
      worker.onerror=fail
    }
    worker.postMessage(message)
  }
  return {
    stop,
    async ask(words,plain=false){
      if(broken||!words.length)return null
      try{return await new Promise(done=>{waiting.set(++next,done);post({id:next,words,plain})})}catch{return fail()}
    },
    fill(){if(!broken)try{post({fill:true})}catch{fail()}},
  }
}
const page=asker(()=>new Worker(new URL('dictionary-worker.js',document.baseURI)))
// Gets the full dictionary in the background, once.
export const fillDictionary=page.fill
export async function entriesOf(words){
  return (await page.ask(words))?.entries||words.map(()=>null)
}
export async function resolveWordLookup(rawWord,ask=page.ask) {
  const query=stripWordPunctuation(rawWord).toLowerCase().replace(/'s$/,'')
  if(!/^[a-z]/.test(query)) return {query,data:null}
  const found=await ask([query],true)
  return {query,data:found?.entries[0]||null,late:!!found?.late.length}
}
