import {test} from 'node:test'
import assert from 'node:assert/strict'
import {waitForDictation} from '../src/repeat.mjs'

test('wait for dictation to release audio before the next Repeat prompt',async()=>{
  let elapsed=0
  await waitForDictation({dictating:()=>elapsed<180},ms=>{elapsed+=ms})
  assert.equal(elapsed,400)
})

test('missing or stale macOS status cannot stall Repeat indefinitely',async()=>{
  for(const [dictating,expected] of [[undefined,450],[()=>{throw Error()},450],[()=>true,1200]]){
    let elapsed=0
    await waitForDictation({dictating},ms=>{elapsed+=ms})
    assert.equal(elapsed,expected)
  }
})
