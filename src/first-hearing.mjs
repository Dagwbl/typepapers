// Which words of a sentence typed in dictation were caught the first time it was played.
// A word counts when no letter of it went wrong, it was not shown, and it was typed before the sentence played again.
const letter=c=>!!c&&/[\p{L}\p{N}]/u.test(c)
export const firstHearing=()=>({plays:0,until:Infinity,missed:new Set()})
export function played(hearing,typed){
  if(++hearing.plays===2)hearing.until=typed
}
// A wrong key at this offset. A capital or a punctuation mark cannot be heard, so it is no miss.
export function misheard(hearing,text,offset,key){
  if(key.toLowerCase()===text[offset]?.toLowerCase())return
  if(letter(text[offset]))hearing.missed.add(offset)
  // A letter too many belongs to the word before: "increases" for "increase".
  else if(letter(key)&&offset)hearing.missed.add(offset-1)
}
// words: [{start,end}] as shown. filled: ranges the page fills in by itself, which nobody has to hear.
export function caughtWords(text,words,filled,hearing){
  let heard=0,heardTried=0
  for(const {start,end,raised} of words){
    const own=[]
    for(let i=start;i<end;i++)if(letter(text[i])&&!filled.some(([a,b])=>a<=i&&i<b))own.push(i)
    if(raised||!own.some(i=>/\p{L}/u.test(text[i])))continue
    heardTried++
    if(own.at(-1)<hearing.until&&![...hearing.missed].some(i=>start<=i&&i<end))heard++
  }
  return {heard,heardTried}
}
