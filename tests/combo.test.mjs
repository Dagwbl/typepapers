import test from 'node:test'
import assert from 'node:assert/strict'
import {judge} from '../src/combo.mjs'
test('the accuracy of a sentence gives its stars',()=>{
  const stars=(said,total)=>judge(0,said,total).stars
  assert.deepEqual([20,19,18,17,14,13,0].map(n=>stars(n,20)),[3,2,2,1,1,0,0])
  assert.equal(judge(0,199,200).percent,99,'100% is only for a perfect sentence')
  assert.equal(stars(0,0),3,'a sentence with nothing that must be said')
})
test('a combo grows until a sentence without a star',()=>{
  let combo=0
  for(const said of [10,9,7])combo=judge(combo,said,10).combo
  assert.equal(combo,3)
  const end=judge(combo,6,10)
  assert.deepEqual([end.combo,end.word,end.party],[0,'Oops',false])
})
test('the praise grows with the combo, with fireworks at each new word and every tenth sentence',()=>{
  const list=[...Array(30).keys()].map(n=>judge(n,1,1))
  assert.deepEqual(list.slice(0,11).map(r=>r.word),['Good','Great','Great','Excellent','Excellent','Excellent','Amazing','Amazing','Amazing','Unbelievable','Unbelievable'])
  assert.deepEqual(list.filter(r=>r.party).map(r=>r.combo),[2,4,7,10,20,30])
})
