import test from 'node:test'
import assert from 'node:assert/strict'
import {extractPattern,makeCloze,matchesAnswer,schedule,interval,dayKey,recentDays,totals,week,glance,clock,progress} from '../src/study.mjs'

test('patterns preserve connectors and separate contrasting clauses',()=>{
  const contrast=extractPattern('Although outcomes varied, most participants improved.')
  assert.equal(contrast.pattern,'Although [prior finding], [contrasting finding].')
  assert.equal(extractPattern('However, little is known about sleep.').pattern,'However, little is known about [open question].')
  assert.equal(extractPattern('We found that feedback helps.').category,'Findings')
  assert.equal(extractPattern('The results indicated that feedback helps.').category,'Findings')
  assert.equal(extractPattern('To address this gap, we compared two groups.').category,'Motivation')
  assert.equal(extractPattern('An ordinary sentence.'),null)
})
test('cloze blanks the phrase as a unit, never inside another word',()=>{
  assert.deepEqual(makeCloze({phrase:'in',context:'Findings in context.'}),{before:'Findings ',answer:'in',after:' context.'})
  const note={phrase:'is consistent with',context:'This is consistent with earlier work.'}
  const gap=makeCloze(note)
  assert.equal(gap.before+gap.answer+gap.after,note.context)
  assert.equal(gap.answer,note.phrase)
  assert.ok(matchesAnswer('  IS  consistent with ',gap.answer))
  assert.ok(!matchesAnswer('consistent with',gap.answer))
})
test('whole-sentence and paraphrase notes still yield a gap',()=>{
  assert.equal(makeCloze({phrase:'We found that timing matters.'}).answer,'We found that')
  const gap=makeCloze({phrase:'a novel method',context:'An alternative approach.'})
  assert.equal(gap.cue,'An alternative approach.')
  assert.equal(gap.answer,'method')
})
test('recall ratings schedule with FSRS in increasing order and reset lapses',()=>{
  const now=new Date(2026,11,31,14).getTime()
  const first=['again','hard','good','easy'].map(g=>schedule({},g,now))
  assert.equal(first[0].due,now+600000)
  assert.deepEqual(first.map(s=>s.days),[0,2,3,8])
  assert.equal(dayKey(new Date(first[2].due)),'2027-01-03')
  const second=schedule(first[2],'good',first[2].due)
  assert.ok(second.days>first[2].days*3,'a good review stretches the interval')
  assert.equal(second.reviews,2)
  const lapse=schedule(second,'again',second.due)
  assert.equal(lapse.days,0)
  assert.ok(lapse.fsrs.stability<second.fsrs.stability,'forgetting lowers stability')
  assert.ok(schedule(lapse,'good',lapse.due).days<second.days*2)
  // A schedule saved before FSRS carries its interval over.
  const old=schedule({days:300,due:now,reviews:6},'easy',now)
  assert.ok(old.days>300&&old.days<=3650)
  assert.equal(interval({},'again',now),'10m')
  assert.equal(interval({},'good',now),'3d')
  assert.throws(()=>schedule({},'unknown'))
})
test('weekly totals use local dates and count empty days',()=>{
  const dates=recentDays(new Date(2027,0,2,0,1))
  assert.equal(dates[0],'2026-12-27')
  assert.equal(dates[6],'2027-01-02')
  const result=totals([{sentences:1,ms:30},{},{sentences:2,hits:7,attempts:8,cloze:2,correct:1}])
  assert.deepEqual(result,{sentences:3,ms:30,hits:7,attempts:8,cloze:2,correct:1,reviews:0})
})
test('the report week keeps empty days and leaves today out of the usual speed',()=>{
  const now=new Date(2027,0,2,9),data={
    '2026-12-31':{sentences:4,attempts:500,hits:480,ms:120000},
    '2027-01-02':{sentences:2,attempts:300,hits:300,ms:36000,cards:5}
  }
  const {days,sentences,ms,usual}=week(k=>data[k],now)
  assert.equal(days.length,7)
  assert.deepEqual([days[4].date,days[4].speed,days[4].accuracy],['2026-12-31',48,96])
  assert.deepEqual([days[5].sentences,days[5].speed,days[5].accuracy],[0,null,null])
  assert.deepEqual([days[6].sentences,days[6].speed],[2,100])
  assert.deepEqual([sentences,ms],[6,156000])
  assert.deepEqual(usual,{speed:48,accuracy:96})
  assert.deepEqual(week(()=>({}),now).usual,{speed:null,accuracy:null})
})
test('the report leads with the last seven days and compares them with the seven before',()=>{
  const now=new Date(2027,0,2,9),at=(m,d)=>new Date(2026,m,d,23,30).getTime()
  const data={'2027-01-02':{recalled:3,recallTried:4,heard:9,heardTried:10},'2026-12-27':{recalled:1,recallTried:1},
    '2026-12-26':{heard:1,heardTried:2,recalled:5,recallTried:9},'2026-12-19':{recalled:99,recallTried:99}}
  const entries={a:{kind:'pattern',uses:[{text:'x',at:at(11,27)},{text:'y',at:at(11,31)}]},b:{kind:'pattern',uses:[{text:'z',at:at(11,26)}]},
    c:{kind:'pattern',uses:[]},d:{text:'a saved sentence'}}
  const p=progress(k=>data[k],entries,now)
  assert.equal(p.saved,3)
  assert.deepEqual(p.now,{recalled:4,recallTried:5,heard:9,heardTried:10,patterns:1,sentences:2,caught:90})
  assert.deepEqual(p.before,{recalled:5,recallTried:9,heard:1,heardTried:2,patterns:1,sentences:1,caught:50})
  assert.equal(progress(()=>null,undefined,now).now.caught,null)
})
test('live numbers keep their digits, and 100.0% means no slips',()=>{
  assert.deepEqual(glance(0,0,0),{speed:'–',accuracy:'–'})
  assert.deepEqual(glance(300,300,61000),{speed:59,accuracy:'100.0'})
  assert.equal(glance(10000,9999,60000).accuracy,'99.9')
  assert.equal(glance(1000,970,60000).accuracy,'97.0')
  assert.deepEqual([0,65000,3725000].map(clock),['00:00:00','00:01:05','01:02:05'])
})
test('a misspelling is marked letter by letter',async()=>{
  const {spellDiff}=await import('../src/study.mjs')
  const r=spellDiff('hydratin','hydration')
  assert.equal(r.answer.filter(x=>!x.ok).map(x=>x.t).join(''),'o')
  assert.ok(r.typed.every(x=>x.ok))
  const s=spellDiff('conductivaty','conductivity')
  assert.equal(s.typed.filter(x=>!x.ok).map(x=>x.t).join(''),'a')
  assert.equal(s.answer.filter(x=>!x.ok).map(x=>x.t).join(''),'i')
  assert.ok(spellDiff('Mitigate','mitigate').answer.every(x=>x.ok))
})
