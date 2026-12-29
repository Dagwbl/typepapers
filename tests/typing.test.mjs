import {test} from 'node:test'
import assert from 'node:assert/strict'
import {onTyping,del,skipWord,previousWord} from '../src/typing.mjs'
import {SYMBOLS,spans,skipEntries,skipPreview} from '../src/academic.mjs'
import {READY_RULES} from '../src/settings.mjs'

const all=Object.fromEntries(SYMBOLS.map(name=>[name,true]))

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
  assert.deepEqual(enter(sentence,'example she said 2026',{ignoreCase:true,...all}),{input:sentence,errors:[]})
  assert.equal(del(sentence,spans(sentence,all)),'"Example," she said (202')
})
test('space can be supplied automatically as in TypeWords',()=>{
  assert.deepEqual(enter('A B.', 'AB.',{skipSpace:true}),{input:'A B.',errors:[]})
})
test('strict mode requires the end punctuation',()=>{
  assert.equal(enter('End.', 'End').input,'End')
  assert.equal(enter('End.', 'End',{stops:true}).input,'End.')
})

test('skipping a word consumes attached punctuation and leaves the next word to type',()=>{
  const text = 'Use “well-known,” terms.'
  assert.equal(skipWord(text,'Use “well'),'Use “well-known,” ')
  assert.equal(skipWord(text,'Use'),'Use “well-known,” ')
  assert.equal(skipWord(text,'Use “well-known,” '),text)
})

test('skipping a word steps past text already set to auto-fill',()=>{
  const text = 'Use (Fig. 3) terms.'
  const ranges = spans(text,{references:true,brackets:true})
  assert.equal(skipWord(text,'Us',ranges),'Use (Fig. 3) ')
})

test('passWrong moves past the expected character, as a right key would', async () => {
  const {passWrong, onTyping} = await import('../src/typing.mjs')
  const s = {skipSpace:false, ignoreCase:false}
  const r = onTyping('cat sat', 'c', 'x', s, [])
  assert.equal(r.wrong, 'x')
  assert.equal(passWrong('cat sat', r.offset, s, []), 'ca')
  assert.equal(passWrong('cat, sat', 2, {...s, stops:true}), 'cat,')
})

test('withMisses marks source characters without replacing them in a finished sentence', async () => {
  const {withMisses} = await import('../src/typing.mjs')
  assert.deepEqual(withMisses('cat ', 0, undefined), [{text:'cat ', missed:false}])
  // "The cat sat" typed as "The cxt_sat": offsets count from the start of the sentence.
  const misses = {5:'x', 7:'_'}
  assert.deepEqual(withMisses('The ', 0, misses), [{text:'The ', missed:false}])
  assert.deepEqual(withMisses('cat ', 4, misses), [
    {text:'c', missed:false}, {text:'a', missed:true}, {text:'t', missed:false}, {text:' ', missed:true}])
})

test('each symbol group is skipped on its own', () => {
  const text='The "wet" mix (type A) lost 25% of its well-known mass, or 1.5 kg.'
  const typed={brackets:'The "wet" mix type A lost 25% of its well-known mass, or 1.5 kg.',
    signs:'The "wet" mix (type A) lost 25 of its well-known mass, or 1.5 kg.',
    quotes:'The wet mix (type A) lost 25% of its well-known mass, or 1.5 kg.',
    stops:'The "wet" mix (type A) lost 25% of its well-known mass or 1.5 kg',
    hyphens:'The "wet" mix (type A) lost 25% of its wellknown mass, or 1.5 kg.'}
  assert.deepEqual(Object.keys(typed).sort(),[...SYMBOLS].sort())
  for(const [name,keys] of Object.entries(typed))assert.deepEqual(enter(text,keys,{[name]:true}),{input:text,errors:[]},name)
})
test('a skipped symbol or phrase leaves one space to type', () => {
  for(const [text,keys,settings] of [
    ['peaks (Fig. 3) of mortar','peaks of mortar',{references:true,brackets:true}],
    ['a = b','a b',{signs:true}],['fell by 5 %.','fell by 5',{signs:true,stops:true}],
    ['at 40 MPa and','at 40 and',{rules:[{text:'MPa',on:true}]}],['at 40 MPa.','at 40.',{rules:[{text:'MPa',on:true}]}],
    ['at 40 MPa and','at and',{numbers:true,rules:[{text:'MPa',on:true}]}]
  ])assert.deepEqual(enter(text,keys,settings),{input:text,errors:[]},text)
})
test('own entries match whole words, and symbols one by one', () => {
  assert.deepEqual(skipEntries(' ()% '),['(',')','%'])
  assert.deepEqual(skipEntries('MPa,  et  al., wt.%'),['MPa','et al.','wt.%'])
  assert.deepEqual(skipEntries('“–'),['"','-'])
  assert.deepEqual(skipEntries('  '),[])
  const at=(text,entry)=>spans(text,{rules:[{text:entry,on:true}]})
  assert.equal(at('MPas or XMPa or mpa','MPa').length,0)
  assert.deepEqual(at('40MPa','MPa'),[[2,5]])
  // Every symbol is literal, never a pattern.
  for(const c of '.*+?^${}()|[]\\/-&#~@%')assert.deepEqual(at('a'+c+'b',c),[[1,2]],c)
})
test('typing a filled symbol out of habit is not a mistake', () => {
  assert.deepEqual(enter('mix (type A) lost 25% of','mix (type A) lost 25% of',{brackets:true,signs:true}),{input:'mix (type A) lost 25% of',errors:[]})
  assert.equal(onTyping('mix (type','mix (','%',{brackets:true}).wrong,'%')
  assert.equal(onTyping('mix type','mix ','(',{brackets:true}).wrong,'(')
})

test('text in brackets is skipped whole, but not inside a word', () => {
  for(const [text,keys] of [
    ['Perlite (EP) fell (by volume), and rose.','Perlite fell, and rose.'],['It grew (see (a) and b) fast.','It grew fast.'],
    ['Mix (type A) with Al(OH)3 now.','Mix with Al(OH)3 now.'],['It rose (twice).','It rose.'],['An (open one.','An (open one.']
  ])assert.deepEqual(enter(text,keys,{rules:[{...READY_RULES[0],on:true}]}),{input:text,errors:[]},text)
})
test('regular expressions between slashes', () => {
  const skip=(text,keys,...list)=>assert.deepEqual(enter(text,keys,{rules:list.map(text=>({text,on:true}))}),{input:text,errors:[]},text)
  skip('Cured (in water) for 28 days here.','Cured for here.','/\\([^)]*\\)/','/\\d+ days?/')
  skip('The MIX set.','The set.','/mix/i')
  skip('A well-known mix.','A wellknown mix.','/\\-/')
  skip('The β phase.','The phase.','/\\p{Script=Greek}/')
  assert.deepEqual(skipEntries(' /a, b|(c)/i '),['/a, b|(c)/i'])
  assert.deepEqual(skipEntries('/'),['/'])
  // An error, an empty match or a match of everything leaves the sentence to type.
  for(const bad of ['/(/','/x*/','/.*/'])assert.deepEqual(spans('One two.',{rules:[{text:bad,on:true}]}),[],bad)
})
test('the preview counts matches and explains a broken pattern', () => {
  const text=['Cured for 7 days.','Cured for 28 days, then 7 days.']
  assert.deepEqual(skipPreview(['/\\d+ days/'],text),{count:3,examples:['7 days','28 days']})
  assert.equal(skipPreview(['MPa'],text).count,0)
  assert.match(skipPreview(['/(/'],text).error,/^\S.*group$/i)
})

test('an apostrophe inside a word is not a quote', () => {
  const text="The 'dry' mix's mass."
  assert.deepEqual(enter(text,"The dry mix's mass.",{quotes:true}),{input:text,errors:[]})
})

test('hidden context sentences show separate blanks only for typeable words', async () => {
  const {contextWordParts}=await import('../src/typing.mjs')
  const {visibleWords,citations,raisedCitations}=await import('../src/academic.mjs')
  const text='DR. GREEN: Pick 12 flowers [4] from [5].'
  const settings={speakerLabels:true,numbers:true,hideCitations:true}
  const words=visibleWords(text,citations(text),raisedCitations(text))
  const rows=contextWordParts(words,undefined,spans(text,settings))
  assert.deepEqual(rows.filter(w=>w.underline).map(w=>w.word),['Pick','flowers','from','.'])
  assert.ok(rows.filter(w=>w.raised).every(w=>!w.underline))
  assert.ok(rows.filter(w=>w.underline).every(w=>w.parts.every(p=>!p.text.endsWith(' '))))
  assert.deepEqual(rows.find(w=>w.word==='Pick').gap,[{text:' ',missed:false}])
  assert.equal(rows.map(w=>w.parts.concat(w.gap).map(p=>p.text).join('')).join(''),words.map(w=>w.word+(w.nextSpace?' ':'')).join(''))
  assert.ok(contextWordParts(words,undefined).every(w=>!w.underline))
  assert.ok(contextWordParts(words,undefined,spans(text,{...settings,speakerLabels:false})).find(w=>w.word==='DR.').underline)
})

test('word blanks and completed context preserve original spacing and mark mistakes',async()=>{
  const {contextWordParts}=await import('../src/typing.mjs')
  const {visibleWords}=await import('../src/academic.mjs')
  const words=visibleWords('Cat sat.')
  const pending=contextWordParts(words,{1:'x',3:'_'},[])
  assert.deepEqual(pending[0].parts,[{text:'C',missed:false},{text:'a',missed:true},{text:'t',missed:false}])
  assert.deepEqual(pending[0].gap,[{text:' ',missed:true}])
  const completed=contextWordParts(words,{1:'x',3:'_'})
  assert.equal(completed.some(w=>w.underline),false)
  assert.deepEqual(completed[0].parts,[...pending[0].parts,...pending[0].gap])
})

test('word navigation handles a partial word, a pending space and the last word',()=>{
  const text='The quick brown fox'
  assert.equal(skipWord(text,'The qu'),'The quick ')
  assert.equal(skipWord(text,'The quick'),'The quick brown ')
  assert.equal(skipWord(text,'The quick brown '),text)
  assert.equal(previousWord(text,text.length),16)
  assert.equal(previousWord(text,16),10)
  assert.equal(previousWord(text,12),10)
  assert.equal(previousWord(text,9),4)
  assert.equal(previousWord(text,0),0)
})

test('both directions ignore speaker labels, citations, extra spaces and automatic fills',()=>{
  const text='MRS. WILLIAMS: Use  28 days [3] here.'
  const ranges=spans(text,{speakerLabels:true,numbers:true,hideCitations:true})
  const use=text.indexOf('Use'),days=text.indexOf('days'),here=text.indexOf('here')
  assert.equal(skipWord(text,'',ranges),text.slice(0,days))
  assert.equal(skipWord(text,text.slice(0,use+3),ranges),text.slice(0,here))
  assert.equal(previousWord(text,here,ranges),days)
  assert.equal(previousWord(text,days,ranges),use)
  assert.equal(previousWord(text,use,ranges),use)
})
