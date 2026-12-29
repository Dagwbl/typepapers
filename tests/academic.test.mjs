import test from 'node:test'
import assert from 'node:assert/strict'
import {aggregate,spans,mark,summary,newRun} from '../src/academic.mjs'
import {onTyping,del} from '../src/typing.mjs'
import {wrongWord} from '../src/session.mjs'
const flags={numbers:true,links:true,references:true,math:true}
function enter(text,keys,settings=flags){
  let input=''
  for(const key of keys){
    const r=onTyping(text,input,key,settings)
    assert.equal(r.wrong,'',JSON.stringify({key,input,expected:r.expected}))
    input=r.input
  }
  return input
}
test('academic spans retain the original paper text',()=>{
  const sentence='See Fig. 3(b) for 94.2% accuracy [24–27].'
  assert.equal(enter(sentence,'See for accuracy.'),sentence)
  assert.equal(enter('Results (Smith, 2026) differ.','Results differ.'),'Results (Smith, 2026) differ.')
  assert.equal(enter('At p < 0.05 we agree.','At we agree.'),'At p < 0.05 we agree.')
})
test('links and identifiers are handled separately',()=>{
  const text='See https://example.org/doc and 10.1000/abc.'
  assert.equal(enter(text,'See and.'),text)
  assert.deepEqual(spans('CIFAR-100',flags),[])
  assert.deepEqual(spans('2026',flags),[])
  assert.equal(enter('NASA found 3.','found 3.',{abbreviations:true}),'NASA found 3.')
})
test('backspace removes automatic ranges along with the last key',()=>{
  const text='We [12] agree.'
  const input=enter(text,'We ')
  assert.equal(del(input,spans(text,flags)),'We')
})
test('the error offset follows a skipped space or punctuation',()=>{
  for(const text of ['We found','We "found']){
    const input=text.includes('"')?'We ':'We'
    const r=onTyping(text,input,'x',{quotes:true,skipSpace:true})
    assert.equal(wrongWord(text,r.offset).word,'found')
  }
})
test('reaching the last sentence and retries cannot inflate completion',()=>{
  const run=newRun()
  mark(run,0,false)
  assert.equal(mark(run,1,true),true)
  assert.equal(mark(run,1,true),false)
  assert.equal(summary(run,2,12,10,2000).complete,false)
  assert.equal(run.skipped.length,1)
  mark(run,0,true)
  assert.equal(summary(run,2,12,10,2000).complete,true)
  assert.deepEqual(run.skipped,[])
})
test('library vocabulary merges per-paper errors and uses the shared schedule',()=>{
  const group=(key,errors)=>({key,title:key,words:[{word:'paper',errors,last:errors,state:{},status:'active',source:{page:1}}]})
  const items=aggregate([group('a',1),group('b',3)],()=>({state:{due:56},status:'mastered'}))
  assert.equal(items.length,1)
  assert.equal(items[0].errors,4)
  assert.equal(items[0].sources.length,2)
  assert.equal(items[0].status,'mastered')
  assert.equal(items[0].state.due,56)
})
test('v0.7 citation-free bookmark maps back to the same word',async()=>{
  const {parsePaper,cleanProse}=await import('../addon/content/text.js')
  const {resumeWithCitations,fingerprint}=await import('../src/session.mjs')
  const text='Prior work [12] was helpful.'
  const rows=parsePaper(text,[],true)[0].rows
  assert.equal(rows[0].text,text)
  const point={index:0,id:fingerprint('Prior work was helpful.'),offset:13}
  const restored=resumeWithCitations(rows,point,cleanProse)
  assert.equal(restored.input,'Prior work [12] wa')
  assert.equal(resumeWithCitations([{text:'Other work [12] was helpful.'}],point,cleanProse),null)
})
test('citation markers are hidden but citations used as nouns stay',async()=>{
  const {uncited,citations,visibleWords}=await import('../src/academic.mjs')
  const cases={
    'Shrinkage increased [12].':'Shrinkage increased.',
    'Steel fibres [3, 5–7] and glass [8] help.':'Steel fibres and glass help.',
    'Strength rose [1-3]; density fell.':'Strength rose; density fell.',
    'LC3 is promising (Scrivener et al., 2018; Sharma et al. 2021).':'LC3 is promising.',
    'Cracks formed (e.g., Zhao and Li, 2024), then healed.':'Cracks formed, then healed.',
    'As shown in [4], the paste sets.':'As shown in [4], the paste sets.',
    '[3] and [5] reported gains.':'[3] and [5] reported gains.',
    'This agrees with Refs. [2,3].':'This agrees with Refs. [2,3].',
    'Smith et al. (2020) found more.':'Smith et al. (2020) found more.',
    'The previous study [11] has proven it.':'The previous study has proven it.',
    'Following previous studies [11,12], the ratio is fixed.':'Following previous studies, the ratio is fixed.',
    'Values reported in [59,82-85] are lower.':'Values reported in [59,82-85] are lower.',
    'Students argue (Driver, Newton, & Osborne, 2000; van Eemeren et al., 1996).':'Students argue.',
    'The mix (Table 2) differs at 25%.':'The mix (Table 2) differs at 25%.',
  }
  for(const [text,spoken] of Object.entries(cases))assert.equal(uncited(text),spoken)
  const text='Shrinkage increased [12].'
  assert.deepEqual(visibleWords(text,citations(text)).map(w=>[w.word,w.nextSpace]),[['Shrinkage',true],['increased',false],['.',false]])
})
test('hidden citations are skipped while typing',()=>{
  const text='Steel fibres [3, 5–7] and glass [8].'
  assert.equal(enter(text,'Steel fibres and glass.',{hideCitations:true}),text)
})
test('speech writes out abbreviations whose period would sound like a stop',async()=>{
  const {speakable}=await import('../src/academic.mjs')
  const cases={
    'Wang et al. reported a gain of 30 % in Fig. 3.':'Wang et al reported a gain of 30% in Figure 3.',
    'Some binders, e.g., slag, react slowly.':'Some binders, for example, slag, react slowly.',
    'It failed early, i.e. at 7 days (Figs. 2 and 3).':'It failed early, that is, at 7 days (Figures 2 and 3).',
    'This follows Wang et al.':'This follows Wang et al.',
    'There was no. It ended.':'There was no. It ended.',
  }
  for(const [text,said] of Object.entries(cases))assert.equal(speakable(text),said)
})
test('a citation the sentence needs is raised and never typed',async()=>{
  const {visibleWords,citations,raisedCitations}=await import('../src/academic.mjs')
  const text='As shown in [2, 5–7], steel [8] helps.'
  const words=visibleWords(text,citations(text),raisedCitations(text))
  assert.deepEqual(words.map(w=>w.word),['As','shown','in','[2, 5–7]',',','steel','helps.'])
  assert.deepEqual(words.filter(w=>w.raised).map(w=>[w.word,w.nextSpace]),[['[2, 5–7]',false]])
  for(const w of words)assert.equal(text.slice(w.start,w.end),w.word)
  assert.equal(enter(text,'As shown in, steel helps.',{hideCitations:true}),text)
})

test('a review card for a misspoken word is checked against what dictation heard',async()=>{
  const {heardWord}=await import('../src/speaking.mjs')
  const {reviewFlow}=await import('../src/learning.mjs')
  assert.equal(heardWord('the pozzolanic reaction','pozzolanic'),true)
  assert.equal(heardWord('puzzle annick','pozzolanic'),false)
  assert.equal(heardWord('trade off','tradeoff'),true)
  assert.equal(heardWord('it sheds light on','shed light on'),false)
  assert.equal(heardWord('Hydration.','hydration'),true)
  assert.deepEqual(reviewFlow([{id:'a',spoken:true},{id:'b'}]).map(c=>c.step),['say','meet'])
})

test("optional dialogue speaker prefixes fill only labels, including OCR turn boundaries", async()=>{
 const {speakerRanges,spans}=await import("../src/academic.mjs");
 for(const text of ["MAN: Give me some glasses.","WOMAN: Which glasses?","MRS. WILLIAMS: He's in bed.","DOCTOR: Open your mouth."]){
   const [[a,b]]=spans(text,{speakerLabels:true});
   assert.equal(a,0);assert.match(text.slice(a,b),/: $/);
   assert.deepEqual(spans(text,{speakerLabels:false}),[]);
 }
 const sentence="He's in bed. ~MR. WILLIAMS: What is the matter?";
 assert.equal(sentence.slice(...speakerRanges(sentence)[0]),"~MR. WILLIAMS:");
 assert.deepEqual(speakerRanges("The ratio is 1:2. NOTE: keep it."),[]);
 assert.deepEqual(speakerRanges("The URL: https://example.test"),[]);
});

test('dialogue names are grouped for display without moving the dialogue',async()=>{
  const {dialogueWords,visibleWords}=await import('../src/academic.mjs')
  const text='~MRS. WILLIAMS: Hi! SOPHIE: Hello. MRS. WILLIAMS: Welcome.'
  const list=dialogueWords(text,visibleWords(text))
  assert.deepEqual(list.map(w=>w.speaker?.name||w.word),['Mrs. Williams','Hi!','Sophie','Hello.','Mrs. Williams','Welcome.'])
  assert.equal(list[0].speaker.slot,list[4].speaker.slot)
  assert.equal(list[0].speaker.slot,0)
  assert.equal(list[2].speaker.slot,1)
  assert.equal(list[1].start,text.indexOf('Hi!'))
})
