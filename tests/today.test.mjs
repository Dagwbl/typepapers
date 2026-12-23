import test from 'node:test'
import assert from 'node:assert/strict'
import {SKILLS,STEPS,doneThisWeek,skillFor,planFor,patternToUse,listeningEnd} from '../src/today.mjs'
const at=(day,h=20)=>new Date(2026,11,day,h)  // 21 December 2026 is a Monday
const ids=({main,more})=>[main?.id,...more.map(s=>s.id)]

test('each weekday has its skill',()=>{
  assert.deepEqual([21,22,23,24,25].map(d=>skillFor(at(d),new Set())),['read','listen','write','speak','use'])
  assert.equal(skillFor(at(23),new Set(['write'])),'write')
})
test('the weekend offers what was missed, and nothing after a full week',()=>{
  assert.equal(skillFor(at(26),new Set(['read','listen'])),'write')
  assert.equal(skillFor(at(27),new Set(SKILLS.map(s=>s.id))),null)
})
test('a week runs from Monday to Sunday, and the main step decides',()=>{
  const days={'2026-12-20':{readings:1},'2026-12-22':{listened:1,dictated:2},'2026-12-23':{written:1}}
  assert.deepEqual([...doneThisWeek(d=>days[d],at(27))],['write'])
  assert.deepEqual([...doneThisWeek(d=>days[d],at(20))],['read'])
  assert.deepEqual([...doneThisWeek(()=>null,at(21,0))],[])
})
test('one task a day, and the rest is more',()=>{
  assert.deepEqual(ids(planFor('listen',{due:10})),['type','review','hear'])
  assert.deepEqual(ids(planFor('speak',{})),['say','talk'])
  assert.deepEqual(ids(planFor('write',{patternsDue:4,patternsSaved:4})),['first','pattern'])
  assert.deepEqual(ids(planFor('use',{patternsDue:1,patternsSaved:2})),['use'])
})
test('without a saved pattern, Friday begins with writing',()=>{
  assert.deepEqual(ids(planFor('use',{})),['first'])
})
test('a free day has only the cards that are due',()=>{
  assert.deepEqual(ids(planFor(null,{due:2})),['review'])
  assert.equal(planFor(null,{}).main,null)
})
test('a task is done when its counter reached the goal',()=>{
  const type=n=>{const {n:have,done}=planFor('listen',{record:{dictated:n}}).main;return [have,done]}
  assert.deepEqual([0,2,3,9].map(type),[[0,false],[2,false],[3,true],[3,true]])
})
test('a review is done when nothing is left, or after a full set',()=>{
  const review=o=>planFor(null,o).main.done
  assert.equal(review({due:10}),false)
  assert.equal(review({due:6,record:{reviewed:4}}),false)
  assert.equal(review({due:10,record:{reviewed:10}}),true)
  assert.equal(review({due:0,record:{reviewed:3}}),true)
})
test('no task of the day takes more than five minutes',()=>{
  for(const s of SKILLS)assert.ok(planFor(s.id,{due:10,patternsDue:5,patternsSaved:5}).main.minutes<=5,s.id)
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
