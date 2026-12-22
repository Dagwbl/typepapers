import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tokens,flexible,sounds,listen} from '../src/speaking.mjs'

const hear=(sentence,said,auto=[])=>listen(sentence.split(' ').map(word=>({word,auto:auto.includes(word)})),tokens(said))
const missed=(sentence,said)=>{const r=hear(sentence,said);return sentence.split(' ').filter((_,i)=>r.states[i]==='missed')}

test('case, punctuation and hyphens do not count',()=>{
  const r=hear('However, this trade-off remains poorly understood.','however this tradeoff remains poorly understood')
  assert.equal(r.complete,true)
  assert.equal(r.said,r.total)
  assert.equal(hear('a lime saturated bath','a lime-saturated bath').complete,true)
})
test('the sentence fills in while it is being said',()=>{
  const r=hear('Water was then added slowly','water was')
  assert.deepEqual(r.states,['said','said','','',''])
  assert.equal(r.next,2)
  assert.equal(r.complete,false)
  assert.equal(hear('Water was then added','').next,0)
})
test('a word left out turns red only after a later word',()=>{
  assert.deepEqual(missed('Water was then added over a period of time','water was'),[])
  assert.deepEqual(missed('Water was then added over a period of time','water was added over a period'),['then'])
})
test('missed words can be said again alone or with the whole sentence',()=>{
  const s='Hydration was stopped by solvent exchange before grinding'
  assert.equal(hear(s,'hydration was stopped by silent exchange before grinding').complete,false)
  assert.equal(hear(s,'hydration was stopped by silent exchange before grinding solvent').complete,true)
  assert.equal(hear(s,'hydration was stopped by silent exchange '+s).complete,true)
})
test('one stray word does not jump ahead',()=>{
  const s='Thermal conductivity fell by more than half at full replacement of the sand'
  assert.deepEqual(missed(s,'thermal conductivity of'),[])
  assert.equal(hear(s,'thermal conductivity of').next,2)
})
test('several skipped words turn red once the reading goes on',()=>{
  assert.deepEqual(missed('Fresh mortar was cast into steel moulds in two layers','fresh mortar steel moulds in two layers'),['was','cast','into'])
})
test('numbers, units and abbreviations never hold the sentence up',()=>{
  for(const w of ['32.5','MPa','LC3','50%','W/m·K','Fig.','e.g.,','λ','(28'])assert.equal(flexible(w),true,w)
  for(const w of ['a','Water','trade-off','mortar.','(perlite)','author’s','and/or'])assert.equal(flexible(w),false,w)
  assert.equal(hear('The LC3 mortar reached 32.5 MPa after curing.','the l c three mortar reached thirty two point five megapascals after curing').complete,true)
  assert.equal(hear('The strength was 32.5 MPa','the strength was').complete,true)
})
test('small numbers match as digits or words',()=>assert.equal(hear('cast in two layers','cast in 2 layers').complete,true))
test('British and American spelling are the same word',()=>
  assert.equal(hear('The behaviour of fibre was analysed and optimised','the behavior of fiber was analyzed and optimized').complete,true))
test('a long term may be misspelled but its ending counts',()=>{
  assert.equal(sounds('metakaolin','metacalin'),true)
  assert.equal(sounds('increased','increases'),false)
  assert.equal(sounds('increase','increased'),false)
  assert.equal(sounds('four','for'),false)
})
test('words filled in by the skip rules are not needed',()=>
  assert.equal(hear('This agrees with (Smith 2020)','this agrees with',['(Smith','2020)']).complete,true))
test('other speech completes nothing',()=>{
  const r=hear('Limestone calcined clay cement was used','so what shall we have for lunch')
  assert.equal(r.said,0)
  assert.equal(r.complete,false)
})
test('a long sentence stays quick with a long transcript',()=>{
  const s=Array.from({length:60},(_,i)=>'word'+String.fromCharCode(97+i%26)+'x').join(' ')
  const began=performance.now()
  hear(s,(s+' ').repeat(4))
  assert.ok(performance.now()-began<400)
})
