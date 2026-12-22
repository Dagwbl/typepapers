import test from 'node:test'
import assert from 'node:assert/strict'
import {createPassage,pauseBefore,trimSilence,upcoming,patience,PATIENCE,PAUSES,AHEAD} from '../src/passage.mjs'

const settle=()=>new Promise(r=>setImmediate(r))
// Each clip lasts 2 s. ready(i) decides when a sentence is available.
function setup({count=8,ready=()=>Promise.resolve(),speed=1,length=()=>2}={}){
  const state={now:0,speed,played:[],cancelled:[],heard:[],waits:[],prepared:[],ended:0,failed:null}
  const stream=createPassage({
    output:{now:()=>state.now,seconds:c=>c.seconds,play(clip,at){state.played.push({...clip,at});return()=>state.cancelled.push(clip.i)}},
    parts:i=>i<count?[ready(i).then(()=>({i,seconds:length(i)}))]:null,
    prepare:i=>state.prepared.push(i),pause:()=>PAUSES.sentence,speed:()=>state.speed,
    onsentence:i=>state.heard.push(i),onwait:w=>state.waits.push(w),onend:()=>state.ended++,onfail:(e,i)=>{state.failed=i}})
  const advance=async to=>{while(state.now<to){state.now=Math.min(to,state.now+.05);stream.tick();await settle()}}
  return {state,stream,advance}
}

test('sentences follow each other with only the chosen pause', async()=>{
  const {state,stream,advance}=setup({count:4})
  stream.start(0)
  await settle()
  const at=state.played.map(p=>p.at)
  for(let i=1;i<at.length;i++)assert.ok(Math.abs(at[i]-at[i-1]-2-PAUSES.sentence)<1e-9)
  await advance(12)
  assert.deepEqual(state.heard,[0,1,2,3])
  assert.ok(state.ended>=1)
})

test('only a few sentences are placed ahead', async()=>{
  const {state,stream,advance}=setup({count:50})
  stream.start(10)
  await settle()
  assert.equal(state.played.at(-1).i,10+AHEAD.most)
  await advance(3)
  assert.equal(state.played.at(-1).i,11+AHEAD.most)
  const long=setup({count:50,length:()=>20})
  long.stream.start(0)
  await settle()
  assert.equal(long.state.played.at(-1).i,AHEAD.sentences)
})

test('short sentences are prepared further ahead than long ones', ()=>{
  const short='All samples were demolded at 1 day.', long='x'.repeat(300)
  const get=list=>i=>list[i]
  assert.equal(upcoming(get([long,long,long,long]),0).length,2)
  assert.equal(upcoming(get([short,long,long,long]),0).length,3)
  assert.equal(upcoming(get(Array(30).fill(short)),0).length,AHEAD.most)
  assert.equal(upcoming(get(Array(30).fill('x'.repeat(150))),0,2).length,6)
  assert.deepEqual(upcoming(get([short]),1),[])
})

test('reports waiting only while nothing is left to hear', async()=>{
  let release
  const late=new Promise(r=>{release=r})
  const {state,stream,advance}=setup({count:3,ready:i=>i===1?late:Promise.resolve()})
  stream.start(0)
  await settle()
  await advance(1)
  assert.deepEqual(state.waits,[true,false])
  await advance(3)
  assert.deepEqual(state.waits,[true,false,true])
  release()
  await settle()
  await advance(4)
  assert.deepEqual(state.waits,[true,false,true,false])
  assert.deepEqual(state.heard,[0,1])
})

test('a new speed keeps the sentence being heard and redoes the rest', async()=>{
  const {state,stream,advance}=setup()
  stream.start(0)
  await settle()
  await advance(1)
  state.played.length=0
  state.speed=2
  stream.retune()
  await settle()
  assert.deepEqual(state.cancelled,[1,2,3,4,5,6,7])
  assert.equal(state.played[0].i,1)
  assert.ok(Math.abs(state.played[0].at-(2.05+PAUSES.sentence/2))<1e-9)
})

test('stop cancels everything and a failure names its sentence', async()=>{
  const {state,stream}=setup({ready:i=>i===2?Promise.reject(new Error('x')):Promise.resolve()})
  stream.start(0)
  await settle()
  assert.equal(state.failed,2)
  stream.stop()
  assert.deepEqual(state.cancelled,[0,1])
})

test('pauses grow with paragraphs and sections', ()=>{
  const rows=[{section:'A',para:1},{section:'A',para:1},{section:'A',para:2},{section:'B',para:3}]
  assert.deepEqual([1,2,3].map(i=>pauseBefore(rows,i)),[PAUSES.sentence,PAUSES.paragraph,PAUSES.section])
  assert.equal(pauseBefore([{},{}],1),PAUSES.sentence)
})

test('trimSilence removes the quiet ends but keeps quiet inside', ()=>{
  const audio=new Float32Array(3000).fill(0)
  audio.fill(.5,1000,1200);audio.fill(.5,1500,1700)
  const out=trimSilence(audio,1000)
  assert.equal(out.length,700+20+50)
  assert.equal(trimSilence(new Float32Array(100),1000).length,100)
})

test('the system voice steps in at once during a download, or after a long silence', ()=>{
  const now={waiting:true,downloading:false,ready:true}
  assert.equal(patience()(.1,{...now,downloading:true,ready:false}),'download')
  const check=patience()
  for(let i=0;i<PATIENCE-1;i++)assert.equal(check(1,now),'')
  assert.equal(check(1,{...now,waiting:false}),'')
  for(let i=0;i<PATIENCE-1;i++)assert.equal(check(1,now),'')
  assert.equal(check(1,now),'slow')
  const loading=patience()
  for(let i=0;i<60;i++)assert.equal(loading(1,{...now,ready:false}),'')
})

test('another voice goes on after the last sentence that was heard to its end', async()=>{
  const {stream,advance}=setup({ready:i=>i<2?Promise.resolve():new Promise(()=>{})})
  stream.start(0)
  await settle()
  await advance(1)
  assert.equal(stream.next(),0)
  await advance(3)
  assert.equal(stream.next(),1)
  await advance(6)
  assert.equal(stream.next(),2)
})
