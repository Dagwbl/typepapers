import {advance,spans} from './academic.mjs'
// Adapted from TypeWords TypingArticle.vue onTyping / next, GPL-3.0, 2026-12-20.
// A PDF sentence is a flat string. Keep the accepted prefix separate from errors.
export function onTyping(sentence, input, letter, settings, ranges=spans(sentence,settings)) {
  const symbol = c => settings.ignoreSymbol && c && /\p{P}/u.test(c)
  let stringIndex = advance(ranges,input.length)
  // Skip opening quotes, punctuation after a space, and similar symbols.
  while (symbol(sentence[stringIndex]) && stringIndex+1 < sentence.length &&
         sentence[stringIndex] !== letter) stringIndex=advance(ranges,stringIndex+1)
  let key = sentence[stringIndex]
  if (key === ' ' && letter !== ' ' && settings.skipSpace) {
    stringIndex=advance(ranges,stringIndex+1)
    while (symbol(sentence[stringIndex]) && stringIndex+1 < sentence.length &&
           sentence[stringIndex] !== letter) stringIndex=advance(ranges,stringIndex+1)
    key = sentence[stringIndex]
  }
  const isRight = settings.ignoreCase
    ? key?.toLowerCase() === letter.toLowerCase()
    : key === letter
  if (!isRight) return {input, offset:stringIndex, wrong:letter, expected:key}
  stringIndex=advance(ranges,stringIndex+1)
  while (symbol(sentence[stringIndex])) stringIndex=advance(ranges,stringIndex+1)
  return {input:sentence.slice(0,stringIndex), wrong:''}
}

export function del(input, ignoreSymbol,ranges=[]) {
  let end=input.length
  while(end){
    const range=ranges.find(([a,b])=>end>a&&end<=b)
    if(range)end=range[0]
    else if(ignoreSymbol&&/\p{P}/u.test(input[end-1]))end--
    else break
  }
  return input.slice(0,Math.max(0,end-1))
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
  let stringIndex=advance(ranges,offset+1)
  while (settings.ignoreSymbol && /\p{P}/u.test(sentence[stringIndex]??'')) stringIndex=advance(ranges,stringIndex+1)
  return sentence.slice(0,stringIndex)
}
