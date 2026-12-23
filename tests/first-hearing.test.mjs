import test from 'node:test'
import assert from 'node:assert/strict'
import {firstHearing,played,misheard,caughtWords} from '../src/first-hearing.mjs'
import {visibleWords} from '../src/academic.mjs'
const text='The strength, however, increase 25 % here.'
const words=visibleWords(text),filled=[[32,36]]
const start=()=>{const h=firstHearing();played(h,0);return h}
const score=h=>caughtWords(text,words,filled,h)
test('every word typed right after one hearing is caught, and filled-in numbers are left out',()=>{
  assert.deepEqual(score(start()),{heard:5,heardTried:5})
})
test('several wrong letters in one word are one miss',()=>{
  const h=start()
  misheard(h,text,5,'d');misheard(h,text,7,'x')
  assert.equal(score(h).heard,4)
})
test('capitals and punctuation cannot be heard, so they are no miss',()=>{
  const h=start()
  misheard(h,text,0,'t');misheard(h,text,12,' ')
  assert.equal(score(h).heard,5)
})
test('an extra letter at the end is a miss of the word before',()=>{
  const h=start(),at=text.indexOf('increase')+8
  misheard(h,text,at,'s')
  assert.equal(score(h).heard,4)
  assert.ok(h.missed.has(at-1))
})
test('words finished after the sentence plays again are not caught',()=>{
  const h=start()
  played(h,12)  // "strength" is complete, its comma is not
  played(h,30)
  assert.deepEqual(score(h),{heard:2,heardTried:5})
})
