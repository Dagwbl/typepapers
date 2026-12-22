import test from 'node:test'
import assert from 'node:assert/strict'
import {keyWords,shortGloss,minutesLeft} from '../src/keywords.mjs'

test('picks uncommon words in sentence order, without citations or abbreviations',()=>{
  const words=keyWords('However, XRD of calcined clay showed that calcined kaolinite dehydroxylates (Smith et al., 2020).')
  assert.deepEqual(words.map(w=>w.word),['calcined','kaolinite','dehydroxylates'])
})
test('notebook words are kept even when short, and win when space is limited',()=>{
  const words=keyWords('The clay lowers conductivity considerably.',{limit:1,marked:w=>w==='clay'})
  assert.deepEqual(words,[{word:'clay',mine:true}])
})
test('short gloss prefers general meanings over subject labels',()=>{
  assert.equal(shortGloss(['','n. 导电率; 传导率; 传导性\n[化] 电导率','','']),'n. 导电率; 传导率')
  assert.equal(shortGloss(['','[化] 电导率','','']),'[化] 电导率')
  assert.equal(shortGloss(null),'')
})
test('time left needs some typing first',()=>{
  const text=['x'.repeat(500)]
  assert.equal(minutesLeft(text,40,1000),null)
  assert.equal(minutesLeft(text,50,60000),2)
  assert.equal(minutesLeft([],50,60000),null)
})
