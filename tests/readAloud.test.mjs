import test from 'node:test'
import assert from 'node:assert/strict'
import {useReadAloud} from '../src/readAloud.mjs'

function setup(list=['One.','Two.','Three.']){
  const calls=[],log=[]
  const reader=useReadAloud({sentences:()=>list,stop:()=>log.push('stop'),
    play:e=>{calls.push(e);return {pause:()=>log.push('pause'),resume:()=>log.push('resume')}}})
  return {reader,calls,log}
}

test('follows the sentence being heard until the passage ends', ()=>{
  const {reader,calls}=setup()
  reader.start(1)
  assert.equal(calls[0].from,1)
  assert.deepEqual(calls[0].sentences,['One.','Two.','Three.'])
  calls[0].onsentence(1)
  assert.equal(reader.spoken.value.size,0)
  calls[0].onsentence(2)
  assert.equal(reader.cursor.value,2)
  assert.deepEqual([...reader.spoken.value],[1])
  calls[0].ended()
  assert.equal(reader.active.value,false)
  assert.equal(reader.running.value,false)
  assert.equal(calls.length,1)
})

test('pause and resume keep the same stream', ()=>{
  const {reader,calls,log}=setup()
  reader.start(0)
  reader.toggle()
  assert.equal(reader.running.value,false)
  assert.equal(reader.active.value,true)
  reader.toggle()
  assert.deepEqual(log,['pause','resume'])
  assert.equal(calls.length,1)
})

test('skipping or clicking restarts there and ignores the old stream', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  reader.skip(1)
  assert.equal(calls[1].from,1)
  calls[0].onsentence(2)
  calls[0].stopped()
  assert.equal(reader.cursor.value,1)
  assert.equal(reader.running.value,true)
  reader.skip(1)
  reader.skip(1)
  assert.equal(calls.length,3)
})

test('when the voice is taken or fails, the place is kept and reading can continue', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  calls[0].onsentence(1)
  calls[0].stopped()
  assert.equal(reader.running.value,false)
  assert.equal(reader.active.value,true)
  reader.toggle()
  assert.equal(calls[1].from,1)
})

test('start is clamped and ignores an empty passage', ()=>{
  const {reader,calls}=setup()
  reader.start(9)
  assert.equal(calls[0].from,2)
  const empty=setup([])
  empty.reader.start(0)
  assert.equal(empty.calls.length,0)
})

test('ending clears the sentences already read', ()=>{
  const {reader,calls,log}=setup()
  reader.start(0)
  calls[0].onsentence(1)
  reader.end()
  assert.equal(reader.spoken.value.size,0)
  assert.deepEqual(log,['stop'])
})
