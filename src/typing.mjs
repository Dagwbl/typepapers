import {advance,spans} from './academic.mjs'
// Adapted from TypeWords TypingArticle.vue onTyping / next, GPL-3.0, 2026-12-20.
// A PDF sentence is a flat string. Keep the accepted prefix separate from errors.
export function onTyping(sentence, input, letter, settings, ranges=spans(sentence,settings)) {
  let stringIndex = advance(ranges,input.length)
  let key = sentence[stringIndex]
  if (key === ' ' && letter !== ' ' && settings.skipSpace) {
    stringIndex=advance(ranges,stringIndex+1)
    key = sentence[stringIndex]
  }
  const isRight = settings.ignoreCase
    ? key?.toLowerCase() === letter.toLowerCase()
    : key === letter
  if (!isRight) {
    // Typing a symbol that was just filled in is a habit, not a mistake.
    if (filledBefore(sentence, input.length, letter, ranges)) return {input, wrong:'', ignored:true}
    return {input, offset:stringIndex, wrong:letter, expected:key}
  }
  return {input:sentence.slice(0,advance(ranges,stringIndex+1)), wrong:''}
}

// Whether the text filled in right before offset end holds this symbol.
export function filledBefore(sentence, end, letter, ranges) {
  const range=ranges.find(([a,b])=>a<end&&end<=b)
  return !!range && !/[\p{L}\p{N}\s]/u.test(letter) && sentence.slice(range[0],end).includes(letter)
}

export function del(input, ranges=[]) {
  const range=ranges.find(([a,b])=>input.length>a&&input.length<=b)
  return input.slice(0,Math.max(0,(range?range[0]:input.length)-1))
}

// Ignore separators and automatic fills before choosing the word and after skipping it.
function nextTypeable(sentence,at,ranges){
  while(at<sentence.length){
    const next=advance(ranges,at)
    if(next>at)at=next
    else if(/\s/.test(sentence[at]))at++
    else break
  }
  return at
}
export function wordJump(sentence,at,ranges=[]){
  const from=nextTypeable(sentence,at,ranges)
  let end=from
  while(end<sentence.length&&!/\s/.test(sentence[end]))end++
  return {from,end,to:nextTypeable(sentence,end,ranges)}
}
export function skipWord(sentence,input,ranges=[]){
  return sentence.slice(0,wordJump(sentence,input.length,ranges).to)
}
// Return to the nearest earlier editable word start, even across filled-in text.
export function previousWord(sentence,at,ranges=[]){
  let previous=advance(ranges,0)
  for(const match of sentence.matchAll(/\S+/g)){
    if(match.index>=at)break
    const start=advance(ranges,match.index)
    if(start<at&&start<match.index+match[0].length)previous=start
  }
  return previous
}

// Split a piece of a sentence that starts at offset start, putting the wrong keys (offset -> key typed)
// where they were typed, so a finished sentence still shows them.
export function withMisses(text, start, misses) {
  const parts=[]
  for(let i=0;i<text.length;i++){
    const miss=misses?.[start+i]
    if(miss==null&&parts.length&&!parts.at(-1).missed)parts.at(-1).text+=text[i]
    else parts.push({text:miss??text[i],missed:miss!=null})
  }
  return parts
}

// Accept a wrong key in place: move past the expected character at offset, as a right key would.
export function passWrong(sentence, offset, settings, ranges=spans(sentence,settings)) {
  return sentence.slice(0,advance(ranges,offset+1))
}

// A whole word may be supplied by a filter even if only its trailing punctuation remains.
export function filledBy(ranges,{start,word}){
  return ranges.some(([a,b])=>a<=start&&b>start&&(b>=start+word.length||!/[\p{L}\p{N}]/u.test(word.slice(b-start))))
}

// Draw a separate blank for each hidden context word, leaving real spaces between them.
// Passing no ranges keeps normal copy and completed context readable without lines.
export function contextWordParts(words,missed,ranges){
  return words.map(w=>{
    const underline=ranges!=null&&!w.raised&&!filledBy(ranges,w)
    return {...w,underline,
      parts:withMisses(w.word+(w.nextSpace&&!underline?' ':''),w.start,missed),
      gap:underline&&w.nextSpace?withMisses(' ',w.end,missed):[]}
  })
}
