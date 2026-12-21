import test from 'node:test'
import assert from 'node:assert/strict'
import {flow,compareDraft,due,sourceID,patternGroups,passageKey,streak} from '../src/learning.mjs'
import {spans} from '../src/academic.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const a={title:'Example A',pdf:'A',section:'Methods',year:2025,text:'We used a different model.'}
const b={...a,pdf:'B',title:'Example B',year:2024,text:'We used a small sample.'}
test('group expressions by function with distinct PDF counts and filters',()=>{
  const results=patternGroups([a,b,b])
  assert.equal(results[0].examples.length,3)
  assert.equal(results[0].papers.size,2)
  assert.equal(patternGroups([a,b],'2025','Methods','Methods')[0].examples.length,1)
  assert.equal(patternGroups([a,b],'','','Results').length,0)
  assert.notEqual(sourceID(a.pdf,a),sourceID(b.pdf,a))
})
test('compare imitation signals in order and reject an unchanged draft',()=>{
  const pattern='Although [finding], [gap] remains unclear.'
  const original='Although it helps, the effect remains unclear.'
  assert.equal(compareDraft(original,pattern,original.toUpperCase()).same,true)
  const result=compareDraft(original,pattern,'Although it helps, the mechanism remains unclear.')
  assert.deepEqual(result.added,['mechanism'])
  assert.ok(result.signals.every(s=>s.found))
  assert.equal(compareDraft(original,pattern,'It remains unclear although we tried.').signals[1].found,false)
})
test('mixed word sessions advance through groups of seven',()=>{
  const items=Array.from({length:8},(_,i)=>({id:String(i)}))
  const steps=flow(items,'mixed')
  assert.equal(steps.length,24)
  assert.equal(new Set(steps.map(x=>x.id)).size,24)
  assert.equal(steps[7].id,'0:dictation')
  assert.equal(steps[21].id,'7:followWrite')
})
test('daily work uses due dates and consecutive active local dates',()=>{
  assert.equal(due([{state:{due:200}},{state:{}},{state:{due:10}}],100).length,2)
  assert.equal(streak(k=>['2026-01-01','2025-12-31'].includes(k)?{imitation:1}:{},new Date(2026,0,2)),2)
})
test('different highlight sets and changed content have distinct report identities',()=>{
  const key=color=>passageKey('pdf',{kind:'highlights',color},'rows')
  assert.notEqual(key('red'),key('blue'))
  assert.notEqual(key('red'),passageKey('pdf',{kind:'highlights',color:'red'},'different'))
})
test('smart skipping covers measured ranges and figure panels',()=>{
  for(const value of ['10-20','10–20','Fig. 2A-C','3.2 ± 0.5','Figure 3(a)–(c)']){
    const sentence='See '+value+' here.'
    const [[a,b]]=spans(sentence,{numbers:true,references:true})
    assert.equal(sentence.slice(a,b).trim(),value)
  }
})
test('journal partitions libraries, serializes writes, and preserves unreadable files',async()=>{
  const js=readFileSync('addon/bootstrap.js','utf8')
  const files=new Map()
  const open=vm.runInNewContext(js.slice(js.indexOf('const journals='),js.indexOf('function libraryBridge'))+';openJournal',{
    PathUtils:{profileDir:'profile',join:(dir,name)=>name},Zotero:{logError(){}},
    IOUtils:{exists:k=>files.has(k),readUTF8:k=>files.get(k),writeUTF8:async(k,v)=>files.set(k,v)}
  })
  const j=await open(1)
  j.put('entries','a',{text:'a'})
  j.put('sessions','words',{guess:'part'})
  await j.drain()
  assert.equal(JSON.parse(files.get('typepapers-1.json')).sessions.words.guess,'part')
  assert.equal((await open(2)).read('entries','a'),undefined)
  files.set('typepapers-3.json','bad')
  const bad=await open(3)
  assert.equal(bad.error(),true)
  assert.equal(bad.put('entries','x',{}),false)
  assert.equal(files.get('typepapers-3.json'),'bad')
})
