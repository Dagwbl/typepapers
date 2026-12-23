import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createContext,runInContext} from 'node:vm'
import {getShortcutKey} from '../src/shortcuts.mjs'
import {stripWordPunctuation,resolveWordLookup} from '../src/dictionary.mjs'
test('TypeWords shortcut mapping distinguishes typing from commands',()=>{
  assert.equal(getShortcutKey({key:'d'}),'D')
  assert.equal(getShortcutKey({key:'d',altKey:true}),'Alt+D')
  assert.equal(getShortcutKey({key:'ArrowLeft',altKey:true}),'Alt+⬅')
  assert.equal(getShortcutKey({key:' ',code:'Space',ctrlKey:true}),'Ctrl+Space')
})
// Runs the dictionary worker here. online(letter) gives a full list or throws.
async function worker(online){
  const calls=[],waiting=[]
  const context=createContext({console,setTimeout:(...a)=>setTimeout(...a).unref(),clearTimeout,URL,self:{location:{href:'chrome://typepapers/content/dictionary-worker.js'}},
    postMessage:data=>waiting.shift()(data),
    fetch:async(url,options)=>{
      const [,kind,letter]=String(url).match(/(content\/dict|^https:.*)\/(\w)\.json$/)
      calls.push((options?'full ':'')+letter)
      if(options){assert.match(options.integrity,/^sha256-.{44}$/);return {ok:true,text:async()=>JSON.stringify(online(letter))}}
      return {json:async()=>JSON.parse(await readFile('addon/content/dict/'+letter+'.json','utf8'))}
    }})
  runInContext(await readFile('addon/content/dictionary-worker.js','utf8'),context)
  const ask=(words,plain)=>new Promise(done=>{waiting.push(done);context.onmessage({data:{id:1,words,plain}})})
  return {ask,calls}
}
const plain=x=>JSON.parse(JSON.stringify(x))
test('lookup resolves punctuation and reads each letter once',async()=>{
  const {ask,calls}=await worker(()=>{throw Error('not needed')})
  assert.equal(stripWordPunctuation('“Research,”'),'Research')
  assert.match((await resolveWordLookup('Research.',ask)).data[1],/研究/)
  assert.equal((await resolveWordLookup('researched',ask)).data[3],'research')
  assert.equal((await resolveWordLookup('!!!',ask)).data,null)
  assert.deepEqual(calls,['r'])
})
test('a rare word comes from the full dictionary, and other forms from their base',async()=>{
  const {ask,calls}=await worker(()=>({zyxed:['','v. 甲','','zyx'],zyx:['zɪks','v. 乙','to zyx','']}))
  assert.deepEqual(plain((await ask(['zyxed'],true)).entries),[['','v. 甲','','zyx']])
  assert.deepEqual(plain((await ask(['zyxed','zzyyxx','the'])).entries.slice(0,2)),[['zɪks','v. 乙','to zyx','zyx'],null])
  assert.deepEqual(calls,['z','full z','t'])
})
test('without a connection common words work and a rare word is reported as late',async()=>{
  const {ask}=await worker(()=>{throw Error('offline')})
  const {entries,late}=plain(await ask(['zone','zyxed']))
  assert.match(entries[0][1],/地/)
  assert.equal(entries[1],null)
  assert.deepEqual(late,['z'])
  assert.equal((await resolveWordLookup('zyxed',ask)).late,true)
})
