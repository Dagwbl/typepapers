import test from 'node:test'
import assert from 'node:assert/strict'
import {fingerprint,resume,sourceKey,wrongWord,recordWrong,tokenAt} from '../src/session.mjs'

const row={text:'Previous studies.',key:'A'}
const point={index:0,key:'A',id:fingerprint(row.text),offset:3,attempts:4,hits:3,concise:true}
test('resume inside a word with counters and focus intact',()=>{
  assert.deepEqual(resume([row],point),{...point,input:'Pre'})
  assert.equal(resume([row],{...point,offset:99}),null)
})
test('relocate unique highlights and reject changed or ambiguous text',()=>{
  const changed={...row,text:'Edited sentence.'}
  assert.equal(resume([changed,row],point).index,1)
  assert.equal(resume([changed,row,row],point),null)
  assert.equal(resume([changed],point),null)
  assert.equal(resume([{...row,key:'B'}],point),null)
})
test('passages have independent bookmarks',()=>{
  const scopes=[{kind:'paper'},{kind:'section',section:0},{kind:'section',section:1},{kind:'highlights',color:'yellow'}]
  assert.equal(new Set(scopes.map(sourceKey)).size,4)
})
test('mistakes use the expected word and skip spaces, citations and punctuation',()=>{
  const text='A (Study), [23] found.'
  assert.equal(tokenAt(text,5).offset,2)
  assert.deepEqual(wrongWord(text,4),{word:'study',offset:2})
  for(const i of [0,1,2,9,12,21])assert.equal(wrongWord(text,i),undefined)
})
test('mistakes group, reopen mastered words and respect ignore',()=>{
  const words=[]
  const item=recordWrong(words,'study',point,1)
  item.status='mastered'
  item.state={days:3,due:100}
  recordWrong(words,'study',point,2)
  assert.equal(words.length,1)
  assert.equal(item.errors,2)
  assert.equal(item.status,'active')
  assert.equal(item.state.due,2)
  item.status='ignored'
  recordWrong(words,'study',point,3)
  assert.equal(item.errors,2)
})
test('progress saved under an earlier spelling of a word still finds its sentence',async()=>{
  const {isRow,resumeWithCitations,fingerprint}=await import('../src/session.mjs')
  const was='The superpl-asticizer was added.',row={text:'The superplasticizer was added.',was}
  assert.ok(isRow(row,fingerprint(was))&&isRow(row,fingerprint(row.text)))
  assert.ok(!isRow({text:'Other.'},fingerprint(was)))
  const point={index:0,id:fingerprint(was),offset:'The superpl-asticizer w'.length,signature:'old'}
  assert.equal(resumeWithCitations([row],point).input,'The superplasticizer w')
})

test('a slip counts once per occasion and a missed spoken word keeps the schedule',async()=>{
  const {recordWrong,recordMissed}=await import('../src/session.mjs')
  const words=[]
  recordWrong(words,'grout',{id:'a'},1,true)
  recordWrong(words,'grout',{id:'a'},1,false)
  recordWrong(words,'grout',{id:'a'},1,false)
  assert.equal(words[0].errors,3)
  assert.equal(words[0].slips,1)
  words[0].state={due:99,reviews:2}
  recordMissed(words,'grout',{id:'a'},5)
  assert.equal(words[0].missed,1)
  assert.deepEqual(words[0].state,{due:99,reviews:2})
  recordMissed(words,'zeolite',{id:'b'},6)
  assert.equal(words[1].errors,0)
  assert.equal(words[1].missed,1)
  words.push({word:'skip',errors:0,status:'ignored',state:{}})
  assert.equal(recordMissed(words,'skip',{id:'c'}),undefined)
})
