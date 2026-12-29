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

// Skip the rest of the displayed word, including attached punctuation, and its following space.
export function skipWord(sentence, input, ranges=[]) {
  const remaining=sentence.slice(input.length)
  let offset=input.length+remaining.match(/^\S*/)[0].length
  while(offset<sentence.length){
    const next=advance(ranges,offset)
    if(next!==offset)offset=next
    else if(/\s/.test(sentence[offset]))offset++
    else break
  }
  return sentence.slice(0,offset)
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
