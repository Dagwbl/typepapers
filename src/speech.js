import {ref, shallowRef, watch} from 'vue'
import {isNatural, synthesize, prepare, playClip, naturalStatus, naturalDownloading, naturalReady, boost, passageOutput} from './natural.js'
import {createPassage, PAUSES, upcoming, patience, PATIENCE} from './passage.mjs'
import {speakable} from './academic.mjs'
import {wordUrl, playWord} from './youdao.mjs'

const SLOW='The natural voice needs more time on this computer, so the system voice is reading.'

// TypeWords sentence/handle contract, with local voices instead of recording URLs.
export function usePlaySentenceAudio(settings) {
  const synth = window.speechSynthesis
  const voices = shallowRef([])
  const speaking = ref(false), audioError = ref(''), preparingSentence = ref(false)
  const systemSpoke = ref(false)  // Whether the latest reading used a system voice, not a recording.
  let limit = PATIENCE  // Shorter once the natural voice was too slow, until it is on time again.
  let active, pending, timeout, patrol, stopClip, passage, generation=0
  function refresh() {
    voices.value = (synth?.getVoices() || []).filter(v=>v.localService)
    if (pending && voices.value.length) playSentenceAudio(pending)
  }
  function stop() {
    generation++
    clearTimeout(timeout)
    clearInterval(patrol)
    pending = null
    const old = active
    active = null
    speaking.value = false
    preparingSentence.value = false
    stopClip?.()
    stopClip = null
    if (old) synth.cancel()
    const reading = passage
    passage = null
    if (reading) { reading.close(); reading.stopped() }
  }
  const systemVoice = () => voices.value.find(v=>v.voiceURI===settings.voice)
    || voices.value.find(v=>v.lang.startsWith('en') && v.default)
    || voices.value.find(v=>v.lang.startsWith('en')) || voices.value[0]
  function utter(text) {
    systemSpoke.value = true
    const voice = systemVoice(), utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = settings.articleSoundSpeed
    utterance.volume = settings.articleSoundVolume/100
    return utterance
  }
  const spokenText = text => speakable(text,settings)
  function playSentenceAudio(event) {
    stop()
    // Citation markers and abbreviation periods break the flow of listening.
    if (!event.word) event = {...event, sentence: event.sentence && spokenText(event.sentence), next: event.next?.map(spokenText).filter(Boolean)}
    audioError.value = ''
    if (!event.sentence || (!event.handle && !settings.articleSound)) return
    const id=generation
    speaking.value=true
    systemSpoke.value=false
    function fail(message){
      if(id!==generation)return
      stop()
      audioError.value=message
      event.failed?.()
    }
    const speed = () => settings.articleSoundSpeed
    const volume = () => settings.articleSoundVolume/100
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
      const allowSystem = !event.waitForNatural && voices.value.length > 0
      // While the voice downloads, or when it cannot keep up, the system voice reads.
      if(naturalDownloading.value && allowSystem) return speak(pass)
      preparingSentence.value=!!event.waitForNatural
      let pieces, given=false
      try {
        pieces = synthesize(event.sentence, settings.voice, speed())
        // A single word leaves the sentences prepared so far alone.
        if(event.next) prepare(event.next, settings.voice, speed())
      } catch (err) { return unavailable(err) }
      const check=patience(limit)
      clearInterval(patrol)
      if(allowSystem) patrol=setInterval(()=>{
        const why=check(.2,{waiting:true,downloading:naturalDownloading.value,ready:naturalReady.value})
        if(!why)return
        clearInterval(patrol)
        given=true
        if(why==='slow'){limit=2;audioError.value=SLOW}
        speak(pass)
      },200)
      function play(k){
        pieces[k].then(clip=>{
          if(id!==generation||given)return
          clearInterval(patrol)
          if(!k){limit=PATIENCE;preparingSentence.value=false}
          stopClip = playClip(clip, volume(), ()=>{
            if(id!==generation)return
            stopClip=null
            if(k+1<pieces.length) timeout=setTimeout(play,PAUSES.clause*1000,k+1)
            else finish(pass, speakNatural)
          }, event.freshOutput)
        }, unavailable)
      }
      function unavailable(err){
        if(id!==generation||given)return
        clearInterval(patrol)
        naturalStatus.value=''
        if(event.waitForNatural || !voices.value.length) return fail('Natural voice unavailable. Check your connection for the first download. '+err.message)
        speak(pass)
        audioError.value='Natural voice unavailable, so the system voice is reading. Check your connection for the first download.'
      }
      play(0)
    }
    // Words and short phrases can use a recording. Without one, the usual voice reads them.
    const url = event.word && !event.local && wordUrl(event.sentence, settings.wordVoice)
    if (url) {
      stopClip = playWord(url, {volume:volume(), speed:speed(),
        ended:()=>{ if(id===generation){stopClip=null;finish(1)} },
        failed:()=>{
          if(id!==generation)return
          playSentenceAudio({...event, local:true})
          // Many phrases have no recording, so only a missing word is worth a message.
          if(!/\s/.test(event.sentence.trim()))audioError.value='No Youdao recording could be played, so your usual voice is reading.'
        }})
      return
    }
    if (isNatural(settings.voice)) return speakNatural(1)
    if (!voices.value.length) {
      pending = event
      timeout = setTimeout(()=>fail('No local voice available. Install a system speech voice.'), 1600)
      return
    }
    function speak(pass){
      if(id!==generation)return
      const utterance = utter(event.sentence)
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

  // Reads a passage from one sentence to the end without gaps. Returns the controls.
  function playPassage({sentences, from, pause, onsentence, onwait, ended, stopped}) {
    stop()
    audioError.value=''
    speaking.value=true
    systemSpoke.value=false
    // Queue only audible sentences. Keep original indices for highlighting and pauses.
    const rows=[]
    let source=from
    function text(i){
      while(rows.length<=i && source<sentences.length){
        const index=source++
        const words=spokenText(sentences[index])
        if(words)rows.push({words,index})
      }
      return rows[i]?.words ?? null
    }
    if(text(0)===null){
      speaking.value=false
      ended()
      return
    }
    let at=0, player, held=false, slow=false
    const current = {close:()=>player?.close(), stopped, retune(){slow=false;player?.retune()}, handover:()=>player?.handover?.(), volume:()=>player?.volume()}
    passage = current
    const mine = () => passage===current
    const heard = i => { if(mine()){at=i;onsentence(rows[i].index)} }
    function finish(){
      if(!mine())return
      passage=null
      player.close()
      speaking.value=false
      ended()
    }
    function fail(message){
      if(!mine())return
      stop()
      audioError.value=message
    }

    function natural(){
      const output = passageOutput(settings.articleSoundVolume/100)
      let waiting=true
      const check=patience()
      const stream = createPassage({output, onwait(value){waiting=value;onwait(value)}, onsentence:heard, onend:finish,
        pause:i=>pause(rows[i].index), speed:()=>settings.articleSoundSpeed,
        parts:(i,first)=>text(i)===null ? null : synthesize(text(i), settings.voice, settings.articleSoundSpeed, first),
        prepare:i=>prepare(upcoming(text, i, settings.articleSoundSpeed), settings.voice, settings.articleSoundSpeed),
        onfail(err,i){
          if(!mine())return
          naturalStatus.value=''
          player.close()
          onwait(false)
          if(!voices.value.length) return fail('Natural voice unavailable. Check your connection for the first download. '+err.message)
          at=i
          player=system()
          audioError.value='Natural voice unavailable, so the system voice is reading. Check your connection for the first download.'
        }})
      boost(true)
      output.resume()
      const timer = setInterval(()=>{
        stream.tick()
        if(!mine()||!voices.value.length)return
        const why=check(.06,{waiting:waiting&&!held,downloading:naturalDownloading.value,ready:naturalReady.value})
        if(!why)return
        at=stream.next()
        onwait(false)
        if(why==='slow'){slow=true;audioError.value=SLOW}
        swap()
      },60)
      stream.start(at)
      return {
        pause:()=>output.pause(), resume:()=>output.resume(),
        retune:()=>isNatural(settings.voice)?stream.retune():swap(), volume:()=>output.setVolume(settings.articleSoundVolume/100),
        close(){clearInterval(timer);stream.stop();output.close();boost(false)},
      }
    }

    // The browser starts a queued utterance as soon as the one before it ends,
    // so the next sentence is always handed over early.
    function system(){
      let run=0, waiting, queued=[], leaving=false
      function halt(){run++;clearTimeout(waiting);if(queued.length)synth.cancel();queued=[]}
      function add(i,id){
        const words=text(i)
        if(words===null)return
        const u=utter(words)
        queued.push(u)
        u.onstart=()=>{if(id===run)heard(i)}
        u.onend=()=>{
          if(id!==run)return
          queued.shift()
          if(text(i+1)===null)finish()
          else if(leaving){at=i+1;swap()}
          else add(i+2,id)
        }
        u.onerror=()=>{if(id===run)fail('Speech unavailable. Try a different local voice.')}
        try{synth.speak(u)}catch{u.onerror()}
      }
      function begin(){
        halt()
        if(held)return
        if(!voices.value.length){
          waiting=setTimeout(()=>voices.value.length?begin():fail('No local voice available. Install a system speech voice.'),1600)
          return
        }
        const id=run
        add(at,id)
        add(at+1,id)
      }
      begin()
      // System voices pause unreliably, so pausing goes back to the start of the sentence.
      return {pause:halt, resume:begin, retune:()=>isNatural(settings.voice)?swap():begin(),
        // The natural voice is ready: change after this sentence, or now if paused.
        handover(){if(held)swap();else leaving=true}, volume(){}, close:halt}
    }
    const open = () => isNatural(settings.voice) && !slow && !(naturalDownloading.value && voices.value.length) ? natural() : system()
    function swap(){
      player.close()
      player=open()
      if(held)player.pause()
    }
    player=open()
    return {
      pause(){if(mine()){held=true;speaking.value=false;player.pause()}},
      resume(){if(mine()){held=false;speaking.value=true;player.resume()}},
    }
  }
  watch(()=>settings.speakerLabels,stop)
  watch(()=>[settings.voice,settings.articleSoundSpeed],()=>passage?.retune())
  watch(naturalDownloading,busy=>{
    if(busy||!isNatural(settings.voice))return
    if(naturalReady.value)passage?.handover()
    else if(systemSpoke.value) audioError.value='Natural voice unavailable, so the system voice is reading. Check your connection for the first download.'
  })
  watch(()=>settings.articleSoundVolume,()=>passage?.volume())
  synth?.addEventListener('voiceschanged',refresh)
  refresh()
  window.addEventListener('pagehide',()=>{
    stop()
    synth?.removeEventListener('voiceschanged',refresh)
  },{once:true})
  return {playSentenceAudio,playPassage,stop,speaking,systemSpoke,audioError,voices,naturalStatus,preparingSentence}
}

// Adapted TypeWords usePlayKeyboardAudio/usePlayBeep settings. Synthesize locally.
export function useKeySounds(settings){
  let audio
  window.addEventListener('pagehide',()=>{
    const previous=audio
    audio=null
    previous?.close().catch(()=>{})
  })
  return wrong=>{
    if(wrong?!settings.effectSound:!settings.keyboardSound)return
    const peak=.002*settings.effectVolume
    if(!(peak>0))return
    try{
      audio??=new AudioContext()
      if(audio.state==='suspended')audio.resume().catch(()=>{})
      const t=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain()
      osc.type=wrong?'sine':'triangle'
      osc.frequency.value=wrong?215:980
      const duration=wrong ? .105 : .023
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(peak,t+.002)
      gain.gain.setValueAtTime(peak,t+duration/3)
      gain.gain.exponentialRampToValueAtTime(peak*.01,t+duration)
      osc.connect(gain)
      gain.connect(audio.destination)
      osc.start(t)
      osc.stop(t+duration)
    }catch{/* Audio output may be unavailable. Typing still works. */}
  }
}

