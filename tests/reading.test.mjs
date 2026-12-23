import test from 'node:test'
import assert from 'node:assert/strict'
import {readingParts,partOf,paragraphsOf,readingID,readingEntry,addTry} from '../src/reading.mjs'
const rows=(paras,length=20)=>paras.flatMap((n,p)=>Array.from({length:n},(_,i)=>({text:'p'+p+'s'+i+' '+'word '.repeat(length-1).trim(),para:p,page:p})))

test('a short section stays whole, a long one is cut between paragraphs',()=>{
  const short={name:'Materials',number:'2.1',rows:rows([5,5])}
  const long={name:'Introduction',number:'1',rows:rows([10,5,10,5,10,5])}
  const parts=readingParts([short,long])
  assert.deepEqual(parts.map(p=>p.name),['2.1 Materials','1 Introduction · part 1 of 3','1 Introduction · part 2 of 3','1 Introduction · part 3 of 3'])
  assert.deepEqual(parts.map(p=>p.words),[200,300,300,300])
  assert.equal(parts[0].minutes,1)
})
test('every sentence is in exactly one part, in order',()=>{
  for(const paras of [[1],[60],[3,40,2],[1,1,50,1],[30,1,1,30],[22,22,22]]){
    const all=rows(paras),parts=readingParts([{name:'Paper',rows:all}])
    assert.deepEqual(parts.flatMap(p=>p.rows),all)
    assert.ok(parts.every(p=>p.words>=60||parts.length===1),paras+': '+parts.map(p=>p.words))
    assert.ok(parts.every(p=>p.words<=600),paras+': '+parts.map(p=>p.words))
  }
})
test('text without paragraphs is still cut into parts',()=>{
  const flat=rows([60]).map(({text})=>({text}))
  assert.equal(readingParts([{name:'Custom passage',rows:flat}]).length,4)
  assert.equal(paragraphsOf(rows([2,3])).length,2)
})
test('find the part of a sentence, or of a highlight inside one',()=>{
  const parts=readingParts([{name:'A',rows:rows([3])},{name:'B',rows:[{text:'Perlite lowers the density of mortar.'}]}])
  assert.equal(partOf(parts,parts[1].rows[0]),1)
  assert.equal(partOf(parts,{text:'lowers the density'}),1)
  assert.equal(partOf(parts,{text:'gone'}),0)
  assert.equal(partOf(parts,undefined),0)
})
test('an answer keeps what was remembered and what was corrected, and clears the draft',()=>{
  const [part]=readingParts([{name:'A',rows:rows([3])}])
  const entry={...readingEntry('PDF1','Title',part,null,1),draft:{text:'x'}}
  assert.equal(entry.id,readingID('PDF1',part))
  const once=addTry(entry,{first:' Perlite is light. ',answer:'Perlite is light but weak.',rating:'partly'},2)
  assert.deepEqual(once.tries,[{at:2,first:'Perlite is light.',answer:'Perlite is light but weak.',rating:'partly'}])
  assert.equal(once.draft,undefined)
  assert.equal(addTry(readingEntry('PDF1','Title',part,once,3),{first:'a',answer:'',rating:'yes'},3).tries.length,2)
})
