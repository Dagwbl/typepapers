import test from 'node:test'
import assert from 'node:assert/strict'
import {useReadAloud} from '../src/readAloud.mjs'

function setup(list=['One.','Two.','Three.']){
  const calls=[]
  let stops=0
  const reader=useReadAloud({sentences:()=>list,play:e=>calls.push(e),stop:()=>stops++})
  return {reader,calls,stops:()=>stops}
}

test('reads from the chosen sentence to the end, once each', ()=>{
  const {reader,calls}=setup()
  reader.start(1)
  assert.equal(calls[0].sentence,'Two.')
  assert.equal(calls[0].next,'Three.')
  assert.equal(calls[0].repeats,1)
  calls[0].ended()
  assert.equal(reader.cursor.value,2)
  assert.equal(calls[1].sentence,'Three.')
  calls[1].ended()
  assert.equal(reader.active.value,false)
  assert.equal(reader.running.value,false)
  assert.equal(calls.length,2)
})

test('pause keeps the position and resume continues there', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  reader.pause()
  calls[0].ended()
  assert.equal(calls.length,1)
  assert.equal(reader.cursor.value,0)
  reader.resume()
  assert.equal(calls[1].sentence,'One.')
})

test('clicking another sentence restarts there and ignores the old ending', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  reader.start(2)
  calls[0].ended()
  assert.equal(reader.cursor.value,2)
  assert.equal(calls.length,2)
})

test('a failed voice pauses reading', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  calls[0].failed()
  assert.equal(reader.running.value,false)
  assert.equal(reader.active.value,true)
})

test('start is clamped and ignores an empty passage', ()=>{
  const {reader,calls}=setup()
  reader.start(9)
  assert.equal(calls[0].sentence,'Three.')
  const empty=setup([])
  empty.reader.start(0)
  assert.equal(empty.calls.length,0)
})

test('remembers which sentences were read until reading ends', ()=>{
  const {reader,calls}=setup()
  reader.start(0)
  calls[0].ended()
  assert.deepEqual([...reader.spoken.value],[0])
  reader.start(2)
  assert.deepEqual([...reader.spoken.value],[0])
  reader.end()
  assert.equal(reader.spoken.value.size,0)
})
