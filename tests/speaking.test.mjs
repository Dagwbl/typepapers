import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tokens,flexible,sounds,listen,follow} from '../src/speaking.mjs'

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

const PAPER=['Deep mines expose workers to high rock temperatures.','Ventilation accounts for a large share of the energy used.','A lining that slows the heat flow can reduce this demand.','Expanded perlite is widely used in buildings.']
const split=s=>s.split(' ').map(word=>({word,auto:false}))
// Reads word by word, as the page does. Returns the sentences visited and the words missed.
function read(paper,said,through=true){
  const heard=tokens(said),log=[]
  let at=0,from=0
  for(let n=1;n<=heard.length;n++)for(;at<paper.length;){
    const f=follow(paper.slice(at,at+(through?3:1)).map(split),heard.slice(from,n))
    if(!f.move)break
    log.push([at,f.missed&&f.missed.map(i=>paper[at].split(' ')[i])])
    at+=f.move;from+=f.from
  }
  return {at,log}
}
test('a paper read without a pause is followed sentence by sentence',()=>{
  for(const through of [true,false])assert.deepEqual(read(PAPER,PAPER.join(' '),through),{at:4,log:[[0,[]],[1,[]],[2,[]],[3,[]]]})
})
test('reading on never waits for a missed word, but remembers it',()=>{
  const said=PAPER.join(' ').replace('Ventilation','Generation').replace('demand.','the man')
  assert.deepEqual(read(PAPER,said),{at:4,log:[[0,[]],[1,['Ventilation']],[2,['demand.']],[3,[]]]})
})
test('a pause ends a sentence once the voice has reached its end, also with words heard wrongly',()=>{
  const ended=(sentence,said)=>follow([split(sentence)],tokens(said)).current.ended
  const s='Flowability is a critical characteristic of grouts since it determines the overall quality of the grouted borehole.'
  assert.equal(ended(s,'ability is a critical characteristic of growth since it determines the overall quality of the grouted bohor'),true)
  assert.equal(ended(s,'flowability is a critical characteristic of grouts since it determines the overall'),false)
  assert.equal(ended(s,'flowability is a critical characteristic is a critical characteristic'),false,'said twice')
  assert.equal(ended(PAPER[1],'Generation accounts for a large share of the energy used'),true)
  assert.equal(ended(PAPER[1],'so what shall we have for lunch today'),false)
  assert.equal(ended(PAPER[1],''),false)
})
test('Repeat can distinguish one unrecognized final word from an unfinished sentence',()=>{
  const sentence=split('The weather is lovely today.')
  const heard=text=>follow([sentence],tokens(text)).current
  assert.equal(heard('The weather is lovely').lastWordPending,true)
  assert.equal(heard('The weather is').lastWordPending,false)
  assert.equal(heard('The weather lovely').lastWordPending,false)
  assert.equal(heard('The weather is lovely today.').lastWordPending,false)
})
test('a sentence whose last word was misheard is left when the next one begins',()=>{
  const paper=['It determines the overall quality of the grouted borehole.','Grouts with good flowability can be pumped more easily.','They save energy.'].map(split)
  const said=n=>follow(paper,tokens('it determines the overall quality of the grouted Bohor. Bohor with good fallibility can be pumped'.split(' ').slice(0,n).join(' ')))
  assert.equal(said(11).move,0)
  const now=said(16)
  assert.equal(now.move,1)
  assert.deepEqual(now.missed,[8])
  // After a pause, a first word of the next sentence still counts there.
  assert.equal(said(11).current.ended,true)
  assert.equal(said(11).from,10)
  assert.equal(said(9).from,9)
})
test('a sentence left out is passed, not marked as missed',()=>
  assert.deepEqual(read(PAPER,[PAPER[0],PAPER[2],PAPER[3]].join(' ')).log.map(([i,m])=>[i,m]),[[0,[]],[1,null],[2,[]],[3,[]]]))
test('words shared with the next sentence do not move on by themselves',()=>
  assert.equal(read(PAPER,'deep mines expose workers of the energy').at,0))
test('following a long rambling transcript stays quick',()=>{
  const began=performance.now()
  follow([PAPER[0],PAPER[1],PAPER[2]].map(split),tokens('so what shall we have for lunch today then '.repeat(40)))
  assert.ok(performance.now()-began<200,String(performance.now()-began))
})

test('a word that was heard before stays heard when it is written differently later',()=>{
  const words='Deep mines need cooling'.split(' ').map((word,i)=>({word,got:i<1}))
  const now=listen(words,tokens('leave mines need cooling'))
  assert.equal(now.complete,true)
  assert.deepEqual(listen(words,tokens('leave mines')).states,['said','said','',''])
  assert.deepEqual(listen(words,[]).heard,[true,false,false,false])
})
