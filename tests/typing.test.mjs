import {test} from 'node:test'
import assert from 'node:assert/strict'
import {onTyping,del} from '../src/typing.mjs'

function enter(sentence, keys, settings={}) {
  let input='', errors=[]
  for (const key of keys) {
    const result=onTyping(sentence,input,key,settings)
    input=result.input
    if(result.wrong) errors.push(result.expected)
  }
  return {input,errors}
}
test('a wrong key leaves the current character pending',()=>{
  assert.deepEqual(enter('Two words.', 'Txwow words.'),{input:'Two words.',errors:['w',' ']})
})
test('optional case and symbol handling preserves original spelling and numbers',()=>{
  const sentence='"Example," she said (2026).'
  assert.deepEqual(enter(sentence,'example she said 2026',{ignoreCase:true,ignoreSymbol:true}),{input:sentence,errors:[]})
  assert.equal(del(sentence,true),'"Example," she said (202')
})
test('space can be supplied automatically as in TypeWords',()=>{
  assert.deepEqual(enter('A B.', 'AB.',{skipSpace:true}),{input:'A B.',errors:[]})
})
test('strict mode requires the end punctuation',()=>{
  assert.equal(enter('End.', 'End').input,'End')
  assert.equal(enter('End.', 'End',{ignoreSymbol:true}).input,'End.')
})

test('passWrong moves past the expected character, as a right key would', async () => {
  const {passWrong, onTyping} = await import('../src/typing.mjs')
  const s = {ignoreSymbol:false, skipSpace:false, ignoreCase:false}
  const r = onTyping('cat sat', 'c', 'x', s, [])
  assert.equal(r.wrong, 'x')
  assert.equal(passWrong('cat sat', r.offset, s, []), 'ca')
  assert.equal(passWrong('cat, sat', 2, {...s, ignoreSymbol:true}, []), 'cat,')
})

test('withMisses keeps wrong keys at their place in a finished sentence', async () => {
  const {withMisses} = await import('../src/typing.mjs')
  assert.deepEqual(withMisses('cat ', 0, undefined), [{text:'cat ', missed:false}])
  // "The cat sat" typed as "The cxt_sat": offsets count from the start of the sentence.
  const misses = {5:'x', 7:'_'}
  assert.deepEqual(withMisses('The ', 0, misses), [{text:'The ', missed:false}])
  assert.deepEqual(withMisses('cat ', 4, misses), [
    {text:'c', missed:false}, {text:'x', missed:true}, {text:'t', missed:false}, {text:'_', missed:true}])
})
