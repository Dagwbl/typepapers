// Ways of hiding the current sentence, so that it is typed from memory instead of copied.
//   memory     the next words are hidden while you type, as many as you like, so you read ahead and hold
//              them in mind (option veil, with their number in option wordsAhead)
//   dictation  the text is never shown, only heard (option mask)
import {advance} from './academic.mjs'
// The numbers to choose from. The last one, REST, stands for the rest of the sentence.
export const REST=0
export const STEPS=[1,2,3,4,5,6,8,10,12,15,REST]
export const stepOf=ahead=>ahead===REST?STEPS.length-1:Math.max(0,STEPS.findLastIndex(n=>n&&n<=ahead))
// From five words on, a voice or the notes beside the text would give away what you are recalling.
export const isLong=ahead=>ahead===REST||ahead>=5

export const cover=options=>options.mask?'dictation':options.veil?'memory':''
export function setCover(options,way){
  options.mask=way==='dictation'
  options.veil=way==='memory'
  if(way)options.hideWith=way
}
// The shortcut and a click on the button bring back the way chosen last.
export const toggleCover=options=>setCover(options,cover(options)?'':options.hideWith)

// The choice used to be a number of characters.
export const wordsFor=characters=>characters===REST?REST:Math.max(1,Math.round(characters/6))

// The hidden part of a sentence, [from, to], once typing has passed its start. at is the next offset to type.
// It always ends with a whole word. The word being typed counts as the first one, so the next word
// disappears when a word is finished, and nothing changes in the middle of a word.
export function hiddenPart(ahead,at,start,sentence){
  if(at<=start||at>=sentence.length)return null
  if(ahead===REST)return [at,sentence.length]
  let to=at
  for(let n=0;n<ahead&&to<sentence.length;n++){
    while(sentence[to]===' ')to++
    to=wordEnd(sentence,to)
  }
  return [at,to]
}

// Splits the untyped rest of a word, from offset at, into pieces that are hidden or not.
export function veiled(rest,at,part){
  const from=part?Math.max(0,Math.min(rest.length,part[0]-at)):0,to=part?Math.max(from,Math.min(rest.length,part[1]-at)):0
  return [[rest.slice(0,from),false],[rest.slice(from,to),true],[rest.slice(to),false]].filter(([text])=>text)
}

// Where the word at this offset ends: the next space, or the end of the sentence.
export function wordEnd(sentence,at){
  const end=sentence.indexOf(' ',at)
  return end<0?sentence.length:end
}

// Space pressed before a hidden word is finished: "I don't remember this one".
// The rest of the word counts as missed, and typing goes on at the next word.
export function giveUpWord(sentence,at,ranges){
  const end=wordEnd(sentence,at),misses={}
  let count=0
  for(let i=at;i<end;i++)if(advance(ranges,i)===i){misses[i]=sentence[i];count++}
  return {misses,count,to:advance(ranges,Math.min(sentence.length,end+1))}
}

// A hidden word shows its own letters once it is finished, with the missed ones still marked,
// so what you see is the sentence and not only your guess.
export function corrected(sentence,misses,typedTo){
  return Object.fromEntries(Object.entries(misses).map(([k,v])=>[k,wordEnd(sentence,+k)<=typedTo?sentence[k]:v]))
}
