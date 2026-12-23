import test from 'node:test'
import assert from 'node:assert/strict'
import {suggestKeep,template,pieces,usable,rightPiece,saidPieces,usedPieces,copied,telling,patternEntry,addUse,isPattern,patternDue,duePatterns,recallGrade,reviewed,comesBack,authorsOn,GENERAL,examplesIn,PURPOSES} from '../src/patterns.mjs'
import {extractPattern} from '../src/study.mjs'
const COST='While expanded perlite improves thermal insulation, it comes at the cost of compressive strength.'
const guess=text=>template(text,suggestKeep(text))

test('suggest the frame of a sentence and leave its ideas blank',()=>{
  assert.equal(guess(COST),'While [A] improves [B], it comes at the cost of [C].')
  assert.equal(guess('Few studies have examined how this binder behaves when a porous aggregate replaces sand.'),'Few studies have examined how [A] behaves when [B].')
  assert.equal(guess('Hydration was stopped by solvent exchange.'),'[A] was [B] by [C].')
})
test('only a telling pattern is shown without being asked',()=>{
  const weak='Deep mines expose workers and equipment to high rock temperatures.'
  assert.equal(telling(weak,suggestKeep(weak)),false)
  assert.equal(telling(COST,suggestKeep(COST)),true)
})
test('citations never become part of a pattern',()=>{
  const text='The lower strength may be attributed to the weak zone between the perlite and the paste [4].'
  assert.equal(guess(text),'The lower [A] may be attributed to [B].')
  assert.ok(!guess('Mortar (Smith et al., 2020) improves insulation.').includes('Smith'))
})
test('the reader decides which words stay',()=>{
  assert.equal(template(COST,[0,8,9,10,11]),'While [A], [B] at the cost of [C].')
  assert.equal(usable(pieces(COST,[])),false)
  assert.equal(usable(pieces(COST,Array.from({length:14},(_,i)=>i))),false)
  assert.equal(usable(pieces(COST,[0])),true)
})
test('a rebuilt piece needs the same words, not the same case or punctuation',()=>{
  const piece=pieces(COST,suggestKeep(COST)).filter(p=>p.stays)[2]
  assert.equal(piece.text,'it comes at the cost of')
  assert.ok(rightPiece(' It comes, at the cost of ',piece))
  assert.ok(!rightPiece('it comes at a cost of',piece))
  assert.ok(!rightPiece('',piece))
})
test('saying the sentence fills in only the parts that were said',()=>{
  const list=pieces(COST,suggestKeep(COST)),stays=said=>saidPieces(COST,list,said).pieces.filter((_,i)=>list[i].stays)
  assert.deepEqual(stays('While expanded perlite improves'),[true,true,false])
  assert.deepEqual(stays('While expanded perlite improves thermal insulation it comes with lower compressive strength'),[true,true,false])
  assert.deepEqual(stays(COST),[true,true,true])
  assert.deepEqual(stays(''),[false,false,false])
})
test('find the pattern in an own sentence, in order',()=>{
  const pattern=guess(COST)
  assert.deepEqual(usedPieces(pattern,'While fibre sensors improve coverage, it comes at the cost of easy repair.').map(p=>p.used),[true,false,true])
  assert.deepEqual(usedPieces(pattern,'It comes at the cost of time while quality improves.').map(p=>p.used),[true,true,false])
  assert.ok(copied(COST,COST.toUpperCase()))
  assert.ok(!copied(COST,COST.replace('perlite','clay')))
})
test('a saved pattern collects own sentences once each and survives a changed choice of words',()=>{
  const source={id:'s1',text:COST,title:'Paper',pdf:'P'}
  let entry=addUse(patternEntry(source,suggestKeep(COST),null,1),' My  own sentence. ',true,2)
  assert.ok(isPattern(entry))
  assert.deepEqual(entry.uses,[{text:'My own sentence.',at:2,spoken:true}])
  assert.equal(addUse(entry,'My own sentence.',false,3),entry)
  entry=patternEntry(source,[0],entry,4)
  assert.equal(entry.uses.length,1)
  assert.equal(entry.created,1)
  assert.equal(entry.pattern,'While [A], [B].')
})
const DAY=864e5,saved=(at=0)=>patternEntry({id:'s1',text:COST,title:'Paper',pdf:'P'},suggestKeep(COST),null,at)
test('a saved pattern comes back after two days, oldest first',()=>{
  const a=saved(0),b={...saved(5),id:'b'}
  assert.deepEqual(duePatterns([b,a],2*DAY-1),[])
  assert.deepEqual(duePatterns([b,a],2*DAY+5).map(e=>e.id),[a.id,'b'])
  assert.equal(comesBack(a,2*DAY),'now')
  assert.equal(comesBack(saved(new Date(2026,11,22,23).getTime()),new Date(2026,11,23,1).getTime()),'tomorrow')
})
test('the first try at rebuilding decides when the pattern comes back',()=>{
  assert.equal(recallGrade({right:3,total:3}),'good')
  assert.equal(recallGrade({right:3,total:3,hint:true}),'hard')
  assert.equal(recallGrade({right:2,total:3}),'hard')
  assert.equal(recallGrade({right:1,total:3}),'again')
  assert.equal(recallGrade(null),'again')
  const now=2*DAY,due=r=>patternDue(reviewed(saved(),r,now))-now
  assert.equal(due(null),DAY)
  assert.ok(due({right:3,total:3})>due({right:2,total:3})||due({right:2,total:3})>=DAY)
  let entry=saved(),at=now
  const gaps=[]
  for(let i=0;i<4;i++){entry=reviewed(entry,{right:3,total:3},at);gaps.push(patternDue(entry)-at);at=patternDue(entry)}
  assert.ok(gaps.every((g,i)=>!i||g>gaps[i-1]),gaps.join())
  // Choosing other words later keeps the schedule.
  assert.equal(patternEntry(entry.source,[0],entry,at).state,entry.state)
})
test('examples come from different papers, and one paper speaks twice only to reach three',()=>{
  const row=(pdf,topic)=>({id:pdf+topic,pdf,text:'Few studies have examined how '+topic+' behaves in deep mines at high temperature.'})
  const rows=[row('A','mortar'),row('A','steel'),row('B','shotcrete'),{id:'x',pdf:'C',text:'Hydration was stopped by solvent exchange before grinding the samples.'}]
  assert.deepEqual(authorsOn(examplesIn(rows),'Research gap',false).map(r=>r.id),['Amortar','Bshotcrete'])
  assert.deepEqual(authorsOn(examplesIn(rows),'Research gap').map(r=>r.id),['Amortar','Bshotcrete','Asteel'])
  assert.equal(authorsOn(examplesIn('CDEFGHI'.split('').map(p=>row(p,'rock'))),'Research gap').length,0+1)
  assert.equal(authorsOn(examplesIn('CDEFGHI'.split('').map(p=>row(p,'rock '+p))),'Research gap').length,5)
})
test('every purpose of the writing practice is one the papers are searched for',()=>{
  const examples={'Research gap':'Little is known about this.',Contrast:'While A is good, B is bad.'}
  for(const [c,text] of Object.entries(examples))assert.equal(extractPattern(text).category,c)
  assert.equal(new Set(PURPOSES.map(p=>p[0])).size,12)
})
test('a rewritten sentence keeps the first version, an unchanged one does not',()=>{
  assert.equal(addUse(saved(),'New words.',false,1,'Old words.').uses[0].first,'Old words.')
  assert.equal('first' in addUse(saved(),'Same words.',false,1,' Same  words.').uses[0],false)
})
test('every purpose has general patterns, and an example keeps its signal whole',()=>{
  for(const [name] of PURPOSES)assert.equal(GENERAL[name]?.length,2,name)
  const [r]=examplesIn([{pdf:'A',text:'Thermal conductivity fell by more than half at full replacement.'}])
  assert.match(r.pattern,/fell by/)
})
test('examples are also found in plain wording',()=>{
  const purpose=text=>examplesIn([{pdf:'A',text}])[0]?.purpose
  assert.equal(purpose('This study therefore investigates the balance between insulation and mechanical performance.'),'Purpose')
  assert.equal(purpose('However, these gains often come at the expense of compressive strength.'),'Contrast')
  assert.equal(purpose('The density of the mortar decreased steadily as the perlite content increased.'),'Findings')
  assert.equal(purpose('Expanded perlite is a light and porous volcanic glass with closed pores.'),undefined)
})
