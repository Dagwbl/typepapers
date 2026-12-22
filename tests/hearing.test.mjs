import test from 'node:test'
import assert from 'node:assert/strict'
import {resampler,segmenter,continuations,looping,withoutNumbering,RATE,FRAME} from '../src/hearing.mjs'

const tone=(hz,rate,seconds)=>Float32Array.from({length:rate*seconds},(_,i)=>Math.sin(2*Math.PI*hz*i/rate))
const loud=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
function stream(rate,sound,size){
  const change=resampler(rate),out=[]
  for(let i=0;i<sound.length;i+=size)out.push(...change(sound.subarray(i,i+size)))
  return Float32Array.from(out)
}
test('sound is brought to 16 kHz in one unbroken stream',()=>{
  for(const rate of [16000,44100,48000,96000]){
    const whole=stream(rate,tone(440,rate,1),rate),parts=stream(rate,tone(440,rate,1),128)
    assert.ok(Math.abs(parts.length-RATE)<40,rate+' '+parts.length)
    assert.equal(parts.length,whole.length)
    const wanted=tone(440,RATE,1)
    for(let i=100;i<parts.length-100;i++){
      assert.ok(Math.abs(parts[i]-wanted[i])<.02,rate+' at '+i)
      assert.ok(Math.abs(parts[i]-whole[i])<1e-4)
    }
  }
})
test('sound above what speech needs does not fold back',()=>{
  assert.ok(loud(stream(48000,tone(12000,48000,1),256).slice(200,-200))<.02)
})
function speak(seg,plan){
  const out=[]
  for(const [p,n] of plan)for(let i=0;i<n;i++){const s=seg.add(new Float32Array(FRAME).fill(p),p);if(s)out.push(s.length/FRAME)}
  return out
}
test('a pause ends a stretch of speech, with its beginning kept',()=>{
  const seg=segmenter()
  assert.deepEqual(speak(seg,[[.1,40],[.9,50]]),[])
  assert.ok(seg.open)
  assert.deepEqual(speak(seg,[[.1,16]]),[76])
  assert.equal(seg.open,false)
})
test('clicks are not speech and short pauses do not end a sentence',()=>{
  assert.deepEqual(speak(segmenter(),[[.1,20],[.9,1],[.1,30],[.9,3],[.1,30]]),[])
  assert.deepEqual(speak(segmenter(),[[.9,40],[.1,10],[.9,40],[.1,16]]).length,1)
})
test('long speech is cut at a breath, and never grows without end',()=>{
  assert.equal(speak(segmenter(),[[.9,200],[.1,7]]).length,1)
  const lengths=speak(segmenter(),[[.9,380],[.4,1],[.9,700]])
  assert.equal(lengths[0],380)
  assert.ok(lengths.every(n=>n<=440))
})
test('expected word pieces follow only what was heard',()=>{
  // Pieces from 100 begin a word.
  const starts=id=>id>=100,expected=[100,1,2,101,102,3]
  const next=heard=>[...continuations(heard,expected,starts)]
  assert.deepEqual(next([]),[])
  assert.deepEqual([...continuations([],expected,starts,[100])],[100])
  assert.deepEqual(next([100]),[1])
  assert.deepEqual(next([100,1]),[2])
  assert.deepEqual(next([103,1]),[],'the middle of another word')
  assert.deepEqual(next([100,1,2]),[101])
  assert.deepEqual(next([102]),[3])
  assert.deepEqual(next([102,3]),[])
  assert.deepEqual(next([100,1,2,101,100]),[],'said already')
})
test('endless repeats are found, real speech is not cut',()=>{
  assert.equal(looping([7,1,2,1,2,1,2]),4)
  assert.equal(looping([7,1,2,3,4,1,2,3,4]),4)
  assert.equal(looping([5,5,5]),2)
  assert.equal(looping([1,5,5]),0)
  assert.equal(looping([1,2,3,4,5,1,2]),0)
  assert.equal(looping([]),0)
})
test('invented numbering is dropped, real numbers stay',()=>{
  assert.equal(withoutNumbering('1. Ventilation and refrigeration. 2.'),'Ventilation and refrigeration.')
  assert.equal(withoutNumbering('1. 2. 3.'),'')
  assert.equal(withoutNumbering('It rose from 4.2 to 2.9 after 28 days.'),'It rose from 4.2 to 2.9 after 28 days.')
})
