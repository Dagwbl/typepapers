// Optional recordings of single words from Youdao Dictionary. Values of settings.wordVoice.
// The address is the one Youdao's own site uses. It has no public documentation, so it may
// change: every failure goes back to the reader's usual voice.
export const WORD_VOICES=[['youdao:us','Youdao · US'],['youdao:uk','Youdao · UK']]
const TYPES={'youdao:uk':1,'youdao:us':2}

// Only one plain English word is ever sent. Phrases, sentences and data stay on this computer.
export function wordUrl(text,voice){
  const word=String(text).trim().replace(/’/g,"'")
  if(!TYPES[voice]||word.length>45||!/^[a-z]+(?:['-][a-z]+)*$/i.test(word))return null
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
