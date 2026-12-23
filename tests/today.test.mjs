import test from 'node:test'
import assert from 'node:assert/strict'
import {STEPS,planFor,weekSentences,patternToUse,listeningEnd} from '../src/today.mjs'
const at=(day,h=20)=>new Date(2026,11,day,h)  // 21 December 2026 is a Monday
const ids=({main,more})=>[main?.id,...more.map(s=>s.id)]

test('the task is a sentence of your own, and the rest is more',()=>{
  assert.deepEqual(ids(planFor({})),['first','type','say','read','hear','talk'])
  assert.deepEqual(ids(planFor({due:10,patternsSaved:2})),['first','use','review','type','say','read','hear','talk'])
})
test('a pattern that came back is the task',()=>{
  assert.deepEqual(ids(planFor({patternsDue:1,patternsSaved:2})).slice(0,2),['pattern','first'])
})
test('either way of writing is enough for the day',()=>{
  const main=o=>{const {id,done}=planFor(o).main;return [id,done]}
  assert.deepEqual(main({record:{written:1},patternsDue:3,patternsSaved:3}),['first',true])
  assert.deepEqual(main({record:{used:1},patternsDue:2,patternsSaved:3}),['pattern',true])
  assert.deepEqual(main({record:{used:1},patternsSaved:3}),['use',true])
})
test('a step from the list is shown while it runs and once it is done',()=>{
  const main=o=>planFor({chosen:'type',...o}).main.id
  assert.equal(main({}),'first')
  assert.equal(main({record:{dictated:1},doing:'type'}),'type')
  assert.equal(main({record:{dictated:3}}),'type')
  assert.equal(planFor({chosen:'pattern',record:{used:1},patternsSaved:1}).main.id,'use')
})
test('a review is done when nothing is left, or after a full set',()=>{
  const review=o=>planFor(o).more.find(s=>s.id==='review').done
  assert.equal(review({due:10}),false)
  assert.equal(review({due:6,record:{reviewed:4}}),false)
  assert.equal(review({due:10,record:{reviewed:10}}),true)
  assert.equal(review({due:0,record:{reviewed:3}}),true)
})
test('the week begins on Monday, and the newest sentence is first',()=>{
  const uses=[20,21,23].map(d=>({at:+at(d),text:String(d)}))
  assert.deepEqual(weekSentences(uses,at(27)),['23','21'])
  assert.deepEqual(weekSentences(uses.slice(0,1),at(20)),['20'])
})
test('patterns to use: due, then least used, one used today last',()=>{
  const now=at(25),use=d=>({at:+at(d)})
  const p=(id,created,uses=[])=>({id,created,uses})
  const list=[p('today',1,[use(25)]),p('twice',2,[use(21),use(22)]),p('old',3),p('new',4),p('due',0,[use(1)])]
  const next=l=>patternToUse(l,x=>x.id==='due',now)?.id
  assert.equal(next(list),'due')
  assert.equal(next(list.slice(0,4)),'new')
  assert.equal(next(list.slice(0,1)),'today')
  assert.equal(next([]),undefined)
})
test('listening ends with the section, or after about 300 words',()=>{
  const rows=(n,sec,words=20)=>Array.from({length:n},()=>({sec,text:'word '.repeat(words).trim()}))
  assert.equal(listeningEnd([...rows(8,0),...rows(8,1)],2),7)
  assert.equal(listeningEnd([...rows(8,0),...rows(8,1)],6),15)
  assert.equal(listeningEnd(rows(40,0),0),14)
  assert.equal(listeningEnd(rows(3,0),1),2)
})
test('every step has a counter that the plugin keeps',async()=>{
  const {readFile}=await import('node:fs/promises')
  const kept=(await readFile(new URL('../addon/bootstrap.js',import.meta.url),'utf8')).match(/for\(const k of (\["sentences".*?\])\)/)[1]
  for(const s of Object.values(STEPS))assert.ok(JSON.parse(kept).includes(s.counter),s.counter)
})
