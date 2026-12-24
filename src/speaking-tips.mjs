// One short tip after each spoken sentence, from what dictation really shows: which words arrived, and when.
// Speed and pauses inside a phrase matter most for how easily second-language speech is understood (Suzuki and
// Kormos, 2020). Sounds, stress and melody cannot be judged from written words, so there are no tips about them.
import {tokens,flexible} from './speaking.mjs'

const SLOW=90,FAST=170,AIM='100 to 150'  // words a minute; talks at conferences are usually given at about the AIM
const PAUSE=2500,GUESSED=3000  // ms without a new word: the longer one when only the arrival of words shows the silence
const AWAY=15000               // after this the reader did something else
const ROUND=5                  // sentences between two looks at the whole
const JOINERS=new Set('and but or so because which that who when while where whereas since although though if as than'.split(' '))

const stem=word=>word.replace(/(?:ies|ied)$/,'y').replace(/(?:es|ed|ing|s|d|e)$/,'')
// The word that was heard with another ending: "increase" for "increased".
export function otherEnding(word,said,wanted){
  const [want,more]=tokens(word)
  if(!want||more||want.length<4)return ''
  return said.find(h=>h!==want&&h.length>2&&!wanted.has(h)&&stem(h)===stem(want))||''
}
const bare=word=>word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')

export function speakingCoach(){
  let beats=[],found=[],times={},spokenWords=0,spokenTime=0,sentences=0
  const restart=()=>{beats=[]}
  return {
    // The sentence is read again, or the microphone was off: the time until now says nothing.
    restart,
    // reach: how many words of the sentence have been passed. silences: how many pauses the plugin heard itself, or null.
    hear(reach,now,silences=null){
      if(reach>(beats.at(-1)?.reach||0))beats.push({reach,now,silences})
    },
    // words: [{word, auto}] of the sentence. missed: the places of the words that were not heard. said: tokens() of what was heard.
    // Returns {text, word}, where word can be played, or null when there is nothing to improve.
    finish({words,missed,said}){
      let pause=null,length=0
      for(let i=1;i<beats.length;i++){
        const a=beats[i-1],b=beats[i],gap=b.now-a.now,next=words[a.reach]?.word||''
        if(gap>AWAY){length=0;break}
        length+=gap
        const silent=a.silences==null?gap>=GUESSED:gap>=PAUSE&&b.silences>a.silences
        const natural=/[,;:)\u2013\u2014]$/.test(words[a.reach-1]?.word||'')||JOINERS.has(bare(next).toLowerCase())
        if(silent&&!natural&&a.reach>1&&(!pause||gap>pause.gap))pause={gap,next:bare(next)}
      }
      const passed=beats.length>1?beats.at(-1).reach-beats[0].reach:0
      if(length>=2000&&passed>=5){spokenWords+=passed;spokenTime+=length}
      restart()
      const wanted=new Set(words.flatMap(w=>tokens(w.word)))
      const lost=missed.filter(i=>words[i]&&!words[i].auto&&!flexible(words[i].word)).map(i=>bare(words[i].word))
      const endings=lost.map(word=>({word,heard:otherEnding(word,said,wanted)})).filter(e=>e.heard)
      endings.forEach(e=>found.push({kind:'ending',word:e.word}))
      if(pause)found.push({kind:'pause'})
      for(const word of lost)times[word.toLowerCase()]=(times[word.toLowerCase()]||0)+1
      if(++sentences%ROUND===0){
        const tip=whole()
        found=[];spokenWords=spokenTime=0
        if(tip)return tip
      }
      if(endings.length)return {text:`Heard “${endings[0].heard}”, not “${endings[0].word}”. Check the ending`,word:endings[0].word}
      const often=lost.filter(w=>times[w.toLowerCase()]>1).sort((a,b)=>times[b.toLowerCase()]-times[a.toLowerCase()])[0]
      if(often)return {text:`“${often}” missed ${times[often.toLowerCase()]} times. Click to hear it`,word:often}
      if(pause)return {text:`Long pause before “${pause.next}”. Keep the phrase together`,word:''}
      // The longest one is most likely the hard one.
      const hard=[...lost].sort((a,b)=>b.length-a.length)[0]
      return hard?{text:`Missed “${hard}”. Click to hear it`,word:hard}:null
    }
  }
  // What the last sentences have in common.
  function whole(){
    const speed=spokenTime>=10000?Math.round(spokenWords/spokenTime*60000):0
    if(speed&&speed<SLOW)return {text:`Slow: ${speed} words a minute. Aim for ${AIM}`,word:''}
    if(speed>FAST)return {text:`Fast: ${speed} words a minute. Aim for ${AIM}`,word:''}
    const endings=[...new Set(found.filter(f=>f.kind==='ending').map(f=>f.word))]
    if(endings.length>2)return {text:'Watch your word endings: '+endings.slice(-3).join(', '),word:''}
    if(found.filter(f=>f.kind==='pause').length>2)return {text:'Many pauses inside phrases. Read to the comma, then breathe',word:''}
    return null
  }
}
