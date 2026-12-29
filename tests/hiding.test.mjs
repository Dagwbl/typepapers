import test from 'node:test'
import assert from 'node:assert/strict'
import {STEPS,REST,stepOf,isLong,cover,setCover,toggleCover,hiddenPart,veiled,giveUpWord,corrected} from '../src/hiding.mjs'
import {DEFAULTS,resetSettings,loadSettings} from '../src/settings.mjs'

test('one way of hiding at a time, and the switch brings back the last one',()=>{
  const o={...DEFAULTS}
  assert.equal(cover(o),'')
  toggleCover(o);assert.equal(cover(o),'dictation')
  setCover(o,'memory');assert.deepEqual([o.mask,o.veil],[false,true])
  toggleCover(o);assert.equal(cover(o),'')
  toggleCover(o);assert.equal(cover(o),'memory')
  setCover(o,'dictation');assert.deepEqual([o.mask,o.veil],[true,false])
  setCover(o,'memory');o.wordsAhead=6;resetSettings(o);assert.deepEqual([cover(o),o.wordsAhead],['memory',6])
})
test('nothing hides before the first letter, and nothing is left hidden at the end',()=>{
  const text='Fresh mortar was cast.'
  for(const ahead of [2,REST]){
    assert.equal(hiddenPart(ahead,0,0,text),null)
    assert.equal(hiddenPart(ahead,3,3,text),null,'text filled in at the start')
    assert.equal(hiddenPart(ahead,text.length,0,text),null)
  }
  assert.deepEqual(hiddenPart(REST,4,0,text),[4,22])
})
test('whole words hide, and the next one only when a word is finished',()=>{
  const text='Fresh mortar was cast.',shown=(ahead,at)=>text.slice(hiddenPart(ahead,at,0,text)[1])
  assert.equal(shown(1,2),' mortar was cast.')
  for(const at of [6,7,11])assert.equal(shown(1,at),' was cast.','the same all through a word')
  assert.equal(shown(1,12),' cast.','the word is finished')
  assert.equal(shown(2,7),' cast.')
  assert.equal(shown(3,7),'')
  assert.equal(shown(15,7),'')
})
test('an amount saved in characters becomes words',()=>{
  const load=values=>{const o={...DEFAULTS};loadSettings(o,values);return o.wordsAhead}
  assert.deepEqual([{},{ahead:5},{ahead:10},{ahead:30},{ahead:REST},{ahead:30,wordsAhead:3}].map(load),[2,1,2,5,REST,3])
})
test('the slider covers every amount, and the rest of the sentence comes last',()=>{
  STEPS.forEach((n,i)=>assert.equal(stepOf(n),i))
  assert.equal(STEPS.at(-1),REST)
  assert.equal(stepOf(7),5,'a number between two steps')
  assert.deepEqual([2,4,5,REST].map(isLong),[false,false,true,true])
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

test('hidden skips score only unfinished characters, even at a boundary',()=>{
  const sentence='The quick brown fox'
  assert.deepEqual(giveUpWord(sentence,6,[]),{misses:{6:'i',7:'c',8:'k'},count:3,to:10})
  assert.deepEqual(giveUpWord(sentence,9,[]),{misses:{10:'b',11:'r',12:'o',13:'w',14:'n'},count:5,to:16})
  assert.deepEqual(giveUpWord('Use 28 days.',3,[[4,7],[11,12]]),{misses:{7:'d',8:'a',9:'y',10:'s'},count:4,to:12})
  assert.equal(DEFAULTS.spaceSkipsWord,false)
})
