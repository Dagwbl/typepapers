import {ref, shallowRef} from 'vue'
import {isNatural, synthesize, prepare, playClip, naturalStatus} from './natural.js'
import {uncited} from './academic.mjs'

// TypeWords sentence/handle contract, with local voices instead of recording URLs.
export function usePlaySentenceAudio(settings) {
  const synth = window.speechSynthesis
  const voices = shallowRef([])
  const speaking = ref(false), audioError = ref('')
  let active, pending, timeout, stopClip, generation=0
  function refresh() {
    voices.value = (synth?.getVoices() || []).filter(v=>v.localService)
    if (pending && voices.value.length) playSentenceAudio(pending)
  }
  function stop() {
    generation++
    clearTimeout(timeout)
    pending = null
    const old = active
    active = null
    speaking.value = false
    stopClip?.()
    stopClip = null
    if (old) synth.cancel()
  }
  function playSentenceAudio(event) {
    stop()
    // Citation markers like "[12]" break the flow of listening, so they are never read.
    if (!event.word) event = {...event, sentence: event.sentence && uncited(event.sentence), next: event.next && uncited(event.next)}
    audioError.value = ''
    if (!event.sentence || (!event.handle && !settings.articleSound)) return
    const id=generation
    speaking.value=true
    function fail(message){
      if(id!==generation)return
      stop()
      audioError.value=message
      event.failed?.()
    }
    const speed = () => event.word?settings.wordSoundSpeed:settings.articleSoundSpeed
    const volume = () => (event.word?settings.wordSoundVolume:settings.articleSoundVolume)/100
    // After a sentence plays: repeat it, report the end or go idle.
    function finish(pass, again){
      const repeat=!event.word && pass<(event.repeats??settings.repeats)
      if(repeat || event.ended){
        timeout=setTimeout(()=>{
          if(id!==generation)return
          if(repeat)again(pass+1)
          else {speaking.value=false;event.ended()}
        },(event.delay??settings.delay)*1000)
      }else speaking.value=false
    }
    function speakNatural(pass){
      if(id!==generation)return
      const pieces = synthesize(event.sentence, settings.voice, speed())
      if(event.next) prepare([event.next], settings.voice, speed())
      function play(k){
        pieces[k].then(clip=>{
          if(id!==generation)return
          stopClip = playClip(clip, volume(), ()=>{
            if(id!==generation)return
            stopClip=null
            if(k+1<pieces.length) play(k+1)
            else finish(pass, speakNatural)
          })
        }, err=>{
          if(id!==generation)return
          naturalStatus.value=''
          if(!voices.value.length) return fail('Natural voice unavailable. Check your connection for the first download. '+err.message)
          speak(pass)
          audioError.value='Natural voice unavailable, so the system voice is reading. Check your connection for the first download.'
        })
      }
      play(0)
    }
    if (isNatural(settings.voice)) return speakNatural(1)
    if (!voices.value.length) {
      pending = event
      timeout = setTimeout(()=>fail('No local voice available. Install a system speech voice.'), 1600)
      return
    }
    function speak(pass){
      if(id!==generation)return
      const voice = voices.value.find(v=>v.voiceURI===settings.voice)
        || voices.value.find(v=>v.lang.startsWith('en') && v.default)
        || voices.value.find(v=>v.lang.startsWith('en')) || voices.value[0]
      const utterance = new SpeechSynthesisUtterance(event.sentence)
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.rate = speed()
      utterance.volume = volume()
      active = utterance
      utterance.onend = () => {
        if (active !== utterance || generation!==id) return
        active=null
        finish(pass, speak)
      }
      utterance.onerror = () => {
        if(active===utterance) fail('Speech unavailable. Try a different local voice.')
      }
      try { synth.speak(utterance) } catch { utterance.onerror() }
    }
    speak(1)
  }
  synth?.addEventListener('voiceschanged',refresh)
  refresh()
  window.addEventListener('pagehide',()=>{
    stop()
    synth?.removeEventListener('voiceschanged',refresh)
  },{once:true})
  return {playSentenceAudio,stop,speaking,audioError,voices,naturalStatus}
}

// Adapted TypeWords usePlayKeyboardAudio/usePlayBeep settings. Synthesize locally.
export function useKeySounds(settings){
  let audio
  window.addEventListener('pagehide',()=>audio?.close(),{once:true})
  return wrong=>{
    if(wrong?!settings.effectSound:!settings.keyboardSound)return
    try{
      audio??=new AudioContext()
      if(audio.state==='suspended')audio.resume()
      const t=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain()
      osc.type=wrong?'sine':'triangle'
      osc.frequency.value=wrong?215:980
      const duration=wrong ? .105 : .023
      gain.gain.value=.001*settings.effectVolume
      gain.gain.exponentialRampToValueAtTime(.00001,t+duration)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t+duration)
    }catch{/* Audio output may be unavailable. Typing still works. */}
  }
}

