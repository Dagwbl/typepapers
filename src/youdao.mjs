// Optional recordings of words and common phrases from Youdao Dictionary. Values of settings.wordVoice.
// The address is the one Youdao's own site uses. It has no public documentation, so it may
// change: every failure goes back to the reader's usual voice.
export const WORD_VOICES=[['youdao:us','Youdao · US'],['youdao:uk','Youdao · UK']]
const TYPES={'youdao:uk':1,'youdao:us':2}

// A plain English word or a phrase of up to five words, without punctuation or data.
const plain=text=>String(text).trim().replace(/’/g,"'").replace(/\s+/g,' ')
export function isTerm(text){
  const term=plain(text)
  return term.length<=60&&/^[a-z]+(?:['-][a-z]+)*(?: [a-z]+(?:['-][a-z]+)*){0,4}$/i.test(term)
}

// Only such a term is ever sent. Sentences stay on this computer.
export function wordUrl(text,voice){
  const word=plain(text)
  if(!TYPES[voice]||!isTerm(word))return null
  return 'https://dict.youdao.com/dictvoice?audio='+encodeURIComponent(word)+'&type='+TYPES[voice]
}

// Plays a recording and returns a function that stops it. Exactly one of ended and failed is called, unless stopped.
export function playWord(url,{volume=1,speed=1,ended,failed,wait=4000,create=()=>new Audio()}){
  const audio=create()
  let open=true
  function close(){
    open=false
    clearTimeout(timer)
    audio.onplaying=audio.onended=audio.onerror=null
    audio.pause()
  }
  const settle=done=>{if(open){close();done?.()}}
  const timer=setTimeout(()=>settle(failed),wait)
  audio.onplaying=()=>clearTimeout(timer)
  audio.onended=()=>settle(ended)
  audio.onerror=()=>settle(failed)
  audio.volume=volume
  audio.defaultPlaybackRate=audio.playbackRate=speed
  audio.src=url
  audio.play()?.catch(()=>settle(failed))
  return ()=>{if(open)close()}
}
