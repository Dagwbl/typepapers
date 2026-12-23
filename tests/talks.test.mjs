import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {suggestCues,points,heardCues,pointState,roundResult,lengthFor,LENGTHS,time} from '../src/talks.mjs'
import {pauseCounter} from '../src/hearing.mjs'
import {wordsOf} from '../src/patterns.mjs'
const {splitPaper}=createRequire(import.meta.url)('../addon/content/text.js')
const SCRIPT='Deep mines are hot, and cooling them uses a lot of energy.\nWe replaced sand with expanded perlite. Expanded perlite lowered the thermal conductivity by half.'

test('every sentence is a point with a few cue words',()=>{
  const list=points(SCRIPT,{},splitPaper)
  assert.equal(list.length,3)
  for(const p of list)assert.ok(p.cues.length>=1&&p.cues.length<=3,JSON.stringify(p.cues))
  assert.ok(list[1].cues.includes('expanded perlite'))
  assert.ok(!list[2].cues.join().includes('perlite'),'an idea from an earlier point is not repeated: '+list[2].cues)
})
test('chosen cues stay with their sentence when another one changes',()=>{
  const text='We replaced sand with expanded perlite.',cues={[text]:[2]}
  assert.deepEqual(points(SCRIPT,cues,splitPaper)[1].cues,['sand'])
  assert.deepEqual(points('A new first line.\n'+text,cues,splitPaper)[1].cues,['sand'])
  assert.deepEqual(points(text,{[text]:[]},splitPaper)[0].cues,[])
})
test('a sentence without ideas still makes a point',()=>{
  assert.equal(points('This is it.',{},splitPaper).length,1)
  assert.equal(pointState([]),'said')
  assert.ok(suggestCues('Porosity increased.').every(i=>i<wordsOf('Porosity increased.').length))
})
test('points are heard in any words and any order',()=>{
  const list=[{cues:['expanded perlite','sand']},{cues:['energy']},{cues:['shrinkage']}]
  const states=heardCues(list,'So, um, cooling needs energy, and we used expanded perlite.').map(pointState)
  assert.deepEqual(states,['partly','said','missed'])
})
test('a cue is heard with small words between, another ending, or a number in words',()=>{
  const heard=(said,cue)=>heardCues([{cues:[cue]}],said)[0][0]
  for(const [said,cue] of [
    ['So we replaced the sand with perlite.','replaced sand'],['The sand was replaced.','replaced sand'],
    ['from zero to one hundred percent','100%'],['up to a hundred percent','100%'],['from 0% to 100%','100%'],
    ['after twenty-eight days','28 days'],['we tested twenty five, fifty and seventy five percent','75%'],['it dropped to one point eight','1.8'],
    ['we have to cool them','cooling'],['one mixture was weak','mixtures'],['the long term durability','long-term durability'],['five levels','5 levels'],
  ])assert.ok(heard(said,cue),said+' / '+cue)
  for(const [said,cue] of [
    ['We replaced it. Later in the project we also bought some sand.','replaced sand'],['up to fifty percent','100%'],
    ['one hundred and five percent','100%'],['the thermal test','thermal insulation'],['we need more','energy'],['in general','generate'],['','sand'],
  ])assert.ok(!heard(said,cue),said+' / '+cue)
})
test('a round reports time, pace, long pauses and points',()=>{
  const list=[{cues:['energy']},{cues:['sand']}]
  const r=roundResult({list,said:'we need energy '.repeat(20),seconds:30.4,limit:60,pauses:[2.4,5.1],now:1})
  assert.deepEqual(r,{at:1,limit:60,seconds:30,words:60,pace:118,pauses:2,longest:5.1,said:1,total:2})
  assert.equal(roundResult({list,said:'',seconds:30,limit:60,pauses:null}).pace,null)
})
test('a longer script gets longer rounds, and time can run over',()=>{
  assert.equal(lengthFor('word '.repeat(100)),LENGTHS[0])
  assert.equal(lengthFor('word '.repeat(400)),LENGTHS[1])
  assert.equal(time(125),'2:05');assert.equal(time(-7.2),'−0:07')
})
test('only long silences between words count as pauses',()=>{
  const c=pauseCounter(),add=(p,seconds)=>{for(let i=0;i<Math.round(seconds/.032);i++)c.add(p)}
  add(0,5);add(.9,1);add(0,1);add(.9,1);add(0,3);add(.9,1);add(0,1.5);c.add(.9);add(0,1.5);add(.9,1);add(0,9)
  assert.equal(c.pauses.length,2)
  assert.ok(Math.abs(c.pauses[0]-3)<.1&&Math.abs(c.pauses[1]-3)<.2)
})
