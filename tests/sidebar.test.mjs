import test from 'node:test'
import assert from 'node:assert/strict'
import {summarize,headline,shortMeaning,when,dictionary,speak,pronounce} from '../src/sidebar.mjs'
import {dayKey} from '../src/study.mjs'

const now=new Date(2026,11,22,12).getTime()
const mark=(text,pdf='P1',extra={})=>({key:'A'+text,text,pdf,title:'Paper',page:2,label:'3',color:'#aaaaaa',added:now-1000,...extra})

test('a new paper has no progress and no words',()=>{
  const d=summarize({pdf:'P1',now})
  assert.equal(d.typed,0)
  assert.equal(d.percent,0)
  assert.equal(d.week,0)
  assert.equal(d.goal,15)
  assert.equal(headline(d),'')
})
test('the newer progress record wins, so another computer can be ahead',()=>{
  const local={updated:now-9e6,sentences:100,typed:10},remote={updated:now-1e6,sentences:100,typed:35}
  assert.equal(summarize({pdf:'P1',local,remote,now}).percent,35)
  assert.equal(summarize({pdf:'P1',local:{...local,updated:now},remote,now}).percent,10)
})
test('words are the active ones of this paper, newest first, with their place',()=>{
  const vocabulary=[
    {key:'P1',title:'Paper',words:[{word:'hydration',errors:2,slips:2,first:now-5000,last:now-5000,source:{page:4},status:'active',state:{}}]},
    {key:'P2',title:'Other',words:[{word:'hydration',errors:1,slips:1,first:now-9000,last:now-9000,source:{page:1},status:'active',state:{}},
      {word:'elsewhere',errors:5,slips:5,first:now,last:now,source:{page:1},status:'active',state:{}}]}]
  const state=w=>w==='envelopes'?{status:'mastered',state:{}}:w==='in terms of'?{status:'active',state:{due:now+864e5}}:null
  const d=summarize({pdf:'P1',marks:[mark('Mitigate'),mark('envelopes'),mark('in terms of','P1',{added:now-2000})],vocabulary,state,now})
  assert.deepEqual(d.words.map(w=>w.key),['mitigate','in terms of','hydration'])
  assert.equal(d.due,2)
  assert.equal(d.words[0].annotation,'AMitigate')
  assert.equal(d.words[0].label,'3')
  assert.equal(d.words[2].marked,false)
  assert.equal(d.words[2].label,'5')
  assert.equal(headline(d),'3 words')
})
test('today, the week and the streak come from the daily counters',()=>{
  const today=dayKey(new Date(now)),before=dayKey(new Date(now-864e5))
  const read=k=>({['day.'+today]:{sentences:12,ms:7.5*60000},['day.'+before]:{sentences:8,ms:60000}})[k]||{}
  const d=summarize({pdf:'P1',read,goals:{minutes:20},now})
  assert.deepEqual([d.week,d.minutes,d.goal,d.streak],[20,7,20,2])
  assert.equal(d.days.at(-1).sentences,12)
})
test('meanings are cut to one short line',()=>{
  assert.equal(shortMeaning(['','vt. 减轻, 缓和, 使镇静\nvi. 减轻','','']),'减轻，缓和')
  assert.equal(shortMeaning(['','[化] 水合作用','','']),'水合作用')
  assert.equal(shortMeaning(null),'')
})
test('dates read naturally',()=>{
  assert.equal(when(now-3600e3,now),'today')
  assert.equal(when(now-864e5,now),'yesterday')
  assert.equal(when(now-3*864e5,now),'3 days ago')
  assert.match(when(now-30*864e5,now),/^on Nov 22/)
})
test('the dictionary remembers answers and survives a broken worker',async()=>{
  const asked=[]
  const good=dictionary(()=>({postMessage({id,words}){asked.push(words);queueMicrotask(()=>this.onmessage({data:{id,entries:words.map(w=>['',w,'',''])}}))},terminate(){}}))
  assert.equal(good.seen(['a']).get('a'),null)
  await good.lookup(['a','b'])
  assert.equal(good.seen(['a']).get('a')[1],'a')
  assert.equal((await good.lookup(['b','c'])).get('b')[1],'b')
  assert.deepEqual(asked,[['a','b'],['c']])
  const bad=dictionary(()=>({postMessage(){queueMicrotask(()=>this.onerror())},terminate(){}}))
  assert.equal((await bad.lookup(['a'])).get('a'),null)
  assert.equal((await dictionary(()=>{throw Error()}).lookup(['a'])).get('a'),null)
})
test('highlighted words come before mistyped ones',()=>{
  const vocabulary=[{key:'P1',title:'Paper',words:[{word:'graphite',errors:3,slips:3,first:now,last:now,source:{page:4},status:'active',state:{}}]}]
  assert.deepEqual(summarize({pdf:'P1',marks:[mark('mitigate')],vocabulary,now}).words.map(w=>w.key),['mitigate','graphite'])
})
test('a word is read with the chosen voice, else an English one, and reports a missing voice',()=>{
  const said=[],win=voices=>({SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis:{getVoices:()=>voices,cancel(){},speak:u=>said.push([u.text,u.voice.voiceURI])}})
  const voices=[{voiceURI:'zh',lang:'zh-CN',localService:true},{voiceURI:'en1',lang:'en-US',localService:true},{voiceURI:'en2',lang:'en-CA',localService:true}]
  assert.equal(speak(win(voices),'mitigate',{voice:'en2'}),true)
  assert.equal(speak(win(voices),'mitigate',{voice:'kokoro:af'}),true)
  assert.equal(speak(win(voices.slice(0,1)),'mitigate'),false)
  assert.equal(speak({},'mitigate'),false)
  assert.deepEqual(said,[['mitigate','en2'],['mitigate','en1']])
})
test('the sidebar plays Youdao when chosen, and the installed voice when that fails',()=>{
  const said=[],players=[],win={Audio:class{constructor(){players.push(this)}play(){return Promise.resolve()}pause(){this.paused=true}},
    SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis:{getVoices:()=>[{voiceURI:'en',lang:'en-US',localService:true}],cancel(){},speak:u=>said.push(u.text)}}
  assert.equal(pronounce(win,'mitigate',{}),true)
  assert.deepEqual([said.splice(0),players.length],[['mitigate'],0])
  assert.equal(pronounce(win,'in terms of',{wordVoice:'youdao:uk',articleSoundVolume:50}),true)
  assert.match(players[0].src,/audio=in%20terms%20of&type=1$/)
  assert.equal(players[0].volume,.5)
  pronounce(win,'shrinkage cracking',{wordVoice:'youdao:uk'})
  assert.equal(players[0].paused,true)
  assert.deepEqual(said,[])
  players[1].onerror()
  assert.deepEqual(said,['shrinkage cracking'])
})
test('a long meaning cannot widen the pane and push the buttons out of sight',async()=>{
  const {readFile}=await import('node:fs/promises')
  assert.match(await readFile(new URL('../addon/content/sidebar.js',import.meta.url),'utf8'),/\.tp-side\{contain:inline-size;/)
})
