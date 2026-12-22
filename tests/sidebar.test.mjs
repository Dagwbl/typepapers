import test from 'node:test'
import assert from 'node:assert/strict'
import {summarize,headline,shortMeaning,when,dictionary} from '../src/sidebar.mjs'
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
    {key:'P1',title:'Paper',words:[{word:'hydration',errors:2,first:now-5000,last:now-5000,source:{page:4},status:'active',state:{}}]},
    {key:'P2',title:'Other',words:[{word:'hydration',errors:1,first:now-9000,last:now-9000,source:{page:1},status:'active',state:{}},
      {word:'elsewhere',errors:5,first:now,last:now,source:{page:1},status:'active',state:{}}]}]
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
  await good.lookup(['a','b'])
  assert.equal((await good.lookup(['b','c'])).get('b')[1],'b')
  assert.deepEqual(asked,[['a','b'],['c']])
  const bad=dictionary(()=>({postMessage(){queueMicrotask(()=>this.onerror())},terminate(){}}))
  assert.equal((await bad.lookup(['a'])).get('a'),null)
  assert.equal((await dictionary(()=>{throw Error()}).lookup(['a'])).get('a'),null)
})
