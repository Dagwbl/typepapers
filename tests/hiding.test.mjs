import test from 'node:test'
import assert from 'node:assert/strict'
import {STEPS,REST,stepOf,isLong,cover,setCover,toggleCover,hiddenPart,veiled,giveUpWord,corrected} from '../src/hiding.mjs'
import {DEFAULTS,resetSettings} from '../src/settings.mjs'

test('one way of hiding at a time, and the switch brings back the last one',()=>{
  const o={...DEFAULTS}
  assert.equal(cover(o),'')
  toggleCover(o);assert.equal(cover(o),'dictation')
  setCover(o,'memory');assert.deepEqual([o.mask,o.veil],[false,true])
  toggleCover(o);assert.equal(cover(o),'')
  toggleCover(o);assert.equal(cover(o),'memory')
  setCover(o,'dictation');assert.deepEqual([o.mask,o.veil],[true,false])
  setCover(o,'memory');o.ahead=40;resetSettings(o);assert.deepEqual([cover(o),o.ahead],['memory',40])
})
test('nothing hides before the first letter, and nothing is left hidden at the end',()=>{
  for(const ahead of [10,REST]){
    assert.equal(hiddenPart(ahead,0,0,30),null)
    assert.equal(hiddenPart(ahead,3,3,30),null,'text filled in at the start')
    assert.equal(hiddenPart(ahead,30,0,30),null)
  }
  assert.deepEqual(hiddenPart(REST,4,0,30),[4,30])
  assert.deepEqual(hiddenPart(10,4,0,30),[4,14])
  assert.deepEqual(hiddenPart(10,25,0,30),[25,30])
})
test('the slider covers every amount, and the rest of the sentence comes last',()=>{
  STEPS.forEach((n,i)=>assert.equal(stepOf(n),i))
  assert.equal(STEPS.at(-1),REST)
  assert.equal(stepOf(12),1,'a number between two steps')
  assert.deepEqual([10,25,30,REST].map(isLong),[false,false,true,true])
})
test('a word can be partly hidden, at either end',()=>{
  assert.deepEqual(veiled('perlite',10,[4,13]),[['per',true],['lite',false]])
  assert.deepEqual(veiled('perlite',10,[12,40]),[['pe',false],['rlite',true]])
  assert.deepEqual(veiled('perlite',10,[20,30]),[['perlite',false]])
  assert.deepEqual(veiled('perlite',10,null),[['perlite',false]])
  assert.deepEqual(veiled('',10,[4,13]),[])
})
test('giving up a word shows its missing letters and moves to the next word',()=>{
  const text='Fresh mortar was cast.'
  assert.deepEqual(giveUpWord(text,8,[]),{misses:{8:'r',9:'t',10:'a',11:'r'},count:4,to:13})
  assert.equal(giveUpWord(text,18,[]).to,text.length)
  // Text that is filled in for you is passed, not missed.
  const filled=giveUpWord('cast at 28 days',5,[[8,11]])
  assert.deepEqual([filled.count,filled.to],[2,11])
})
test('a finished word shows its own letters, an unfinished one the keys you pressed',()=>{
  const text='Fresh mortar'
  assert.deepEqual(corrected(text,{1:'x',7:'y'},8),{1:'r',7:'y'})
  assert.deepEqual(corrected(text,{1:'x',7:'y'},12),{1:'r',7:'o'})
})
