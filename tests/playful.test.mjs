import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {playful,kindOf} from '../src/playful.mjs'
import {suggestKeep,pieces,template} from '../src/patterns.mjs'
const shards={}
const look=word=>{
  if(!/^[a-z]/.test(word))return null
  const all=shards[word[0]]??=JSON.parse(readFileSync(new URL(`../addon/content/dict/${word[0]}.json`,import.meta.url)))
  return Object.hasOwn(all,word)?all[word]:null
}
const first=()=>0,last=()=>.999
const COST='While expanded perlite improves thermal insulation, it comes at the cost of compressive strength.'
const play=(text,random)=>playful(text,suggestKeep(text),look,random)

test('ideas change and the pattern stays',()=>{
  for(const random of [first,last,Math.random]){
    const p=play(COST,random)
    assert.equal(template(p.text,p.keep),template(COST,suggestKeep(COST)))
    assert.equal(new Set(p.ideas.map(i=>i.text)).size,3)
    assert.ok(!/perlite|insulation|strength/.test(p.text),p.text)
  }
})
test('one, many or something nobody counts',()=>{
  const kind=(blank,before='')=>kindOf(blank,before,look)
  assert.equal(kind('these gains'),'many')
  assert.equal(kind('conventional sensors','with '),'many')
  assert.equal(kind('fiber optic sensors','suggest that '),'many')
  assert.equal(kind('workers and equipment'),'many')
  assert.equal(kind('a porous aggregate'),'one')
  assert.equal(kind('mortar','of the '),'one')
  assert.equal(kind('compressive strength','the cost of '),'stuff')
})
test('a blank that is not a thing keeps its own words',()=>{
  const kind=(blank,before='')=>kindOf(blank,before,look)
  for(const [blank,before] of [['measured','was '],['28 days','of '],['mitigate heat loss','used to '],['porosity controls the strength','that '],['a porous aggregate replaces sand','when '],['absorption','higher water ']])
    assert.equal(kind(blank,before),null,blank)
})
test('articles and capitals fit the new idea',()=>{
  const a=playful('An increase leads to a faster reaction.',[1,2,3],look,first).text
  assert.match(a,/leads to an? /)
  for(let i=0;i<40;i++){
    const t=playful('A porous aggregate improves the mortar.',[3],look).text
    assert.match(t,/^(?:An [aeiou]|A [^aeiou])/)
    assert.match(t,/improves the [a-z]+ [a-z]+\.$/)
  }
})
test('the same idea stays the same, and "higher" needs no second adjective',()=>{
  const twice=playful('Perlite reduces cracking because perlite holds water.',[1,3,5],look)
  assert.equal(twice.ideas[0].text.toLowerCase(),twice.ideas[2].text)
  assert.doesNotMatch(play('The lower strength may be attributed to the weak zone.',first).text,/lower free/)
})
test('without a dictionary answer or a fitting blank the sentence is still whole',()=>{
  const text='Hydration was stopped by solvent exchange.',p=playful(text,suggestKeep(text),()=>null)
  assert.equal(pieces(p.text,p.keep).length,pieces(text,suggestKeep(text)).length)
})
