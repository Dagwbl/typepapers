import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizeTerm,buildNotebook,view,markTerm,toTSV,isDue,relativeDue} from '../src/notebook.mjs'

test('highlights become words or collocations, and sentences are skipped',()=>{
  assert.deepEqual(normalizeTerm(' Mitigate, '),{key:'mitigate',text:'mitigate',kind:'word'})
  assert.deepEqual(normalizeTerm('in terms of'),{key:'in terms of',text:'in terms of',kind:'phrase'})
  assert.equal(normalizeTerm('LC3').text,'LC3')
  assert.equal(normalizeTerm('pozzolanic\u00ad reactivity').key,'pozzolanic reactivity')
  assert.equal(normalizeTerm('(2019)'),null)
  assert.equal(normalizeTerm('This is a full sentence that somebody highlighted in grey by accident.'),null)
})

test('the notebook keeps words mistyped often enough and merges grey highlights',()=>{
  const typed=[
    {word:'hydration',errors:9,slips:4,last:20,status:'active',state:{},sources:[{pdf:'A',title:'Paper A',id:'x'}]},
    {word:'the',errors:7,slips:1,last:30,status:'active',state:{},sources:[{pdf:'A',title:'Paper A',id:'y'}]},
    {word:'clinker',errors:0,saved:true,last:5,status:'active',state:{},sources:[{pdf:'B',title:'Paper B',id:'z'}]}
  ]
  const marks=[
    {key:'K1',text:'Hydration',pdf:'B',title:'Paper B',page:2,added:10,comment:'水化'},
    {key:'K2',text:'shed light on',pdf:'A',title:'Paper A',page:0,added:40},
    {key:'K3',text:'hydration',pdf:'C',title:'Paper C',page:1,added:50}
  ]
  const states={'shed light on':{status:'mastered',state:{reviews:2}}}
  const book=buildNotebook({typed,marks,threshold:3,state:k=>states[k]||null})
  const by=Object.fromEntries(book.filter(e=>e.status!=='pending').map(e=>[e.key,e]))
  assert.deepEqual(Object.keys(by).sort(),['clinker','hydration','shed light on'])
  assert.deepEqual(view(book,{status:'pending'}).map(e=>e.key),['the'])
  assert.equal(by.hydration.errors,4)
  assert.equal(by.hydration.marks,2)
  assert.equal(by.hydration.papers,3)
  assert.equal(by.hydration.comment,'水化')
  assert.equal(by.hydration.added,10)
  assert.equal(by['shed light on'].kind,'phrase')
  assert.equal(by['shed light on'].status,'mastered')
  assert.deepEqual(view(book,{source:'highlight'}).map(e=>e.key),['hydration'])
  assert.deepEqual(view(book,{source:'typing',sort:'errors'}).map(e=>e.key),['hydration'])
  assert.deepEqual(view(book,{status:'mastered'}).map(e=>e.key),['shed light on'])
  assert.deepEqual(view(book,{paper:'B',sort:'alpha'}).map(e=>e.key),['clinker','hydration'])
  assert.deepEqual(view(book,{query:'水'}).map(e=>e.key),['hydration'])
  assert.ok(isDue(by.hydration,100))
  assert.ok(!isDue({status:'active',state:{due:200}},100))
})

test('context marking finds the term and its inflected forms',()=>{
  const hits=s=>markTerm(s.text,s.term).filter(p=>p.hit).map(p=>p.text)
  assert.deepEqual(hits({text:'Fillers mitigated the shrinkage.',term:'mitigate'}),['mitigated'])
  assert.deepEqual(hits({text:'This sheds light on the mechanism.',term:'shed light on'}),['sheds light on'])
  assert.deepEqual(hits({text:'Results shed light on hydration and Hydration kinetics.',term:'hydration'}),['hydration','Hydration'])
  assert.deepEqual(hits({text:'It is well-known that',term:'well known'}),['well-known'])
  assert.equal(markTerm('No match here','zeolite').map(p=>p.text).join(''),'No match here')
})

test('export is tab separated for Anki',()=>{
  const tsv=toTSV([{text:'mitigate',example:'Fly ash\tmitigates\nheat.',comment:'',sources:[{title:'Paper'}]}],()=>'减轻')
  assert.equal(tsv,'mitigate\t减轻\tFly ash mitigates heat.\tPaper\t')
})

test('due labels read naturally',()=>{
  assert.equal(relativeDue(0,1000),'Due now')
  assert.equal(relativeDue(1000+864e5,1000),'Due tomorrow')
  assert.equal(relativeDue(1000+3*864e5,1000),'Due in 3 days')
  assert.equal(relativeDue(1000+2*36e5,1000),'Due in 2 h')
})

test('mistakes count by occasion, and misspoken words have their own reason',()=>{
  const typed=[
    {word:'content',errors:6,last:1,status:'active',state:{},sources:[{pdf:'A',title:'A'}]},          // old per-letter count only
    {word:'grout',errors:5,slips:1,last:2,status:'active',state:{},sources:[{pdf:'A',title:'A'}]},     // one slip, many letters
    {word:'volumetric',errors:0,slips:0,missed:3,last:3,status:'active',state:{},sources:[{pdf:'A',title:'A'}]},
    {word:'sorptivity',errors:4,slips:3,missed:1,last:4,status:'active',state:{},sources:[{pdf:'A',title:'A'}]}
  ]
  const book=buildNotebook({typed,threshold:3})
  const by=Object.fromEntries(book.filter(e=>e.status!=='pending').map(e=>[e.key,e]))
  assert.deepEqual(Object.keys(by).sort(),['sorptivity','volumetric'])
  // Words below the threshold wait outside the notebook; adding one by hand brings it in.
  assert.deepEqual(view(book,{status:'pending',sort:'alpha'}).map(e=>e.key),['content','grout'])
  const added=buildNotebook({typed,threshold:3,state:k=>k==='content'?{status:'active',state:{},saved:true}:null})
  assert.equal(added.find(e=>e.key==='content').status,'active')
  assert.equal(by.volumetric.errors,0)
  assert.equal(by.volumetric.missed,3)
  assert.equal(by.sorptivity.errors,3)
  assert.equal(by.sorptivity.missed,0)
  assert.deepEqual(view(book,{source:'spoken'}).map(e=>e.key),['volumetric'])
  assert.deepEqual(view(book,{source:'typing'}).map(e=>e.key),['sorptivity'])
})
