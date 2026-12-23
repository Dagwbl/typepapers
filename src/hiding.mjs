// Ways of hiding the current sentence, so that it is typed from memory instead of copied.
//   ahead      the next characters disappear while you type, so you read ahead and hold them in mind
//   sentence   the rest of the sentence disappears at the first key
//   dictation  the text is never shown, only heard (option mask; the other two are option veil)
import {advance} from './academic.mjs'
export const AHEAD=10

export const cover=options=>options.mask?'dictation':options.veil
export function setCover(options,way){
  options.mask=way==='dictation'
  options.veil=way==='dictation'?'':way
  if(way)options.hideWith=way
}
// The shortcut and a click on the button bring back the way chosen last.
export const toggleCover=options=>setCover(options,cover(options)?'':options.hideWith)

// The hidden part of a sentence, [from, to], once typing has passed its start. at is the next offset to type.
export function hiddenPart(way,at,start,length){
  if(at<=start||at>=length)return null
  if(way==='sentence')return [at,length]
  if(way==='ahead')return [at,Math.min(length,at+AHEAD)]
  return null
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
