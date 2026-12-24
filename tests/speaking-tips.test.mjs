import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tokens} from '../src/speaking.mjs'
import {speakingCoach,otherEnding} from '../src/speaking-tips.mjs'

const S='The density of the mortar decreased steadily as the perlite content increased.'
// Says a sentence word by word. pace: ms for each word; stops: extra ms before a word.
function say(coach,sentence,{pace=450,stops={},missed=[],heard=sentence,silences=null}={}){
  const words=sentence.split(' ').map(word=>({word,auto:false}));let now=1e6,quiet=0
  words.forEach((_,i)=>{now+=pace+(stops[i]||0);if(stops[i])quiet++;coach.hear(i+1,now,silences&&quiet)})
  return coach.finish({words,missed,said:tokens(heard)})
}
test('a well-read sentence gets no tip',()=>assert.equal(say(speakingCoach(),S),null))
test('another ending is named, and the word can be played',()=>{
  const tip=say(speakingCoach(),S,{missed:[5],heard:S.replace('decreased','decrease')})
  assert.deepEqual(tip,{text:'Heard “decrease”, not “decreased”. Check the ending',word:'decreased'})
  assert.equal(otherEnding('samples',['sample'],new Set(['samples'])),'sample')
  assert.equal(otherEnding('studies',['study'],new Set()),'study')
  assert.equal(otherEnding('samples',['simple'],new Set()),'')
  assert.equal(otherEnding('increased',['increase'],new Set(['increase'])),'','both forms are in the sentence')
  assert.equal(otherEnding('these',['this'],new Set()),'')
})
test('a pause inside a phrase counts, a pause at a comma or a joining word does not',()=>{
  assert.match(say(speakingCoach(),S,{stops:{9:3000}}).text,/^Long pause before “perlite”/)
  assert.equal(say(speakingCoach(),S,{stops:{7:3000}}),null,'before "as"')
  assert.equal(say(speakingCoach(),'However, these gains often come at the expense of strength.',{stops:{1:3000}}),null)
  assert.equal(say(speakingCoach(),S,{stops:{9:1500}}),null,'short')
  assert.equal(say(speakingCoach(),S,{stops:{9:60000}}),null,'away')
})
test('when the plugin listens itself, only a real silence is a pause',()=>{
  const words=S.split(' ').map(word=>({word})),run=silent=>{const c=speakingCoach();let t=0;words.forEach((_,i)=>c.hear(i+1,t+=i===9?3200:400,i>=9?silent:0));return c.finish({words,missed:[],said:[]})}
  assert.equal(run(0),null)
  assert.match(run(1).text,/perlite/)
})
test('a word missed again is counted',()=>{
  const c=speakingCoach()
  assert.equal(say(c,S,{missed:[4]}).text,'Missed “mortar”. Click to hear it')
  assert.equal(say(c,S,{missed:[4]}).text,'“mortar” missed 2 times. Click to hear it')
})
test('every fifth sentence looks at the speed and at what comes back',()=>{
  const five=(o,c=speakingCoach())=>{let tip;for(let i=0;i<5;i++)tip=say(c,S,o);return tip}
  assert.match(five({pace:900}).text,/^Slow: 67 words a minute/)
  assert.match(five({pace:300}).text,/^Fast: 200 /)
  assert.equal(five({pace:450}),null)
  const c=speakingCoach();let tip
  for(const [word,part] of [['samples','sample'],['cooled','cool'],['layers','layer'],['mixes','mix'],['walls','wall']])tip=say(c,`We measured the ${word} again`,{missed:[3],heard:`we measured the ${part} again`})
  assert.equal(tip.text,'Watch your word endings: layers, mixes, walls')
})
test('numbers, units and filled-in words are never called missed',()=>
  assert.equal(speakingCoach().finish({words:[{word:'Strength'},{word:'32.5'},{word:'MPa'},{word:'(Smith)',auto:true}],missed:[1,2,3],said:[]}),null))
