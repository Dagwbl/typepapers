import test from 'node:test'
import assert from 'node:assert/strict'
import {useKeySounds,usePlaySentenceAudio} from '../src/speech.js'

test('outline playback waits for Kokoro through a download and a slow first sentence', async t => {
  t.mock.timers.enable({apis:['setInterval']})
  const system = [], jobs = [], played = []
  let worker
  Object.assign(globalThis, {
    window: {
      speechSynthesis: {
        getVoices: () => [{voiceURI:'system',lang:'en-US',localService:true}],
        addEventListener(){}, cancel(){}, speak:utterance=>system.push(utterance.text),
      },
      addEventListener(){},
    },
    document: {baseURI:'https://example.test/'},
    Worker: class {
      constructor(){worker=this}
      postMessage({type,job}){if(type==='speak')jobs.push(job)}
    },
    SpeechSynthesisUtterance: class {constructor(text){this.text=text}},
    AudioContext: class {
      destination = {}
      createBuffer(){return {copyToChannel(){}}}
      createBufferSource(){return {connect:gain=>gain,start:()=>played.push('Kokoro'),stop(){}}}
      createGain(){return {gain:{},connect(){}}}
    },
  })
  const speech = usePlaySentenceAudio({voice:'kokoro:af_heart',articleSound:true,articleSoundSpeed:1,articleSoundVolume:100})
  t.after(speech.stop)
  const report = data => worker.onmessage({data})

  speech.playSentenceAudio({sentence:'Before the jump.'})
  report({type:'cache',op:'get',id:1,key:'model.onnx'})
  speech.playSentenceAudio({sentence:'After the jump.',waitForNatural:true})
  assert.deepEqual(system, [])
  assert.equal(speech.preparingSentence.value, true)

  report({type:'ready'})
  report({type:'audio',id:jobs[0].id,audio:new Float32Array([1]),rate:100})
  assert.equal(jobs[1].text, 'After the jump.')
  assert.equal(jobs[1].voice, 'af_heart')
  t.mock.timers.tick(10000)
  await Promise.resolve()
  assert.deepEqual(system, [])
  assert.deepEqual(played, [])

  report({type:'audio',id:jobs[1].id,audio:new Float32Array([1]),rate:100})
  await Promise.resolve()
  assert.deepEqual(played, ['Kokoro'])
  assert.equal(speech.preparingSentence.value, false)

  speech.playSentenceAudio({sentence:'Another jump.',waitForNatural:true})
  report({type:'error',id:jobs[2].id,message:'Worker failed.'})
  await Promise.resolve()
  assert.match(speech.audioError.value, /Natural voice unavailable/)
  assert.deepEqual(system, [])

  speech.playSentenceAudio({sentence:'Ordinary playback.'})
  t.mock.timers.tick(10000)
  assert.deepEqual(system, ['Ordinary playback.'])
})

test('typing sounds honor the settings and can play after page restoration', () => {
  const contexts = [], tones = []
  let pagehide
  globalThis.window = {addEventListener(name, listener){if(name==='pagehide')pagehide=listener}}
  globalThis.AudioContext = class {
    currentTime = 0
    destination = {}
    constructor(){contexts.push(this)}
    close(){this.closed=true;return Promise.resolve()}
    createOscillator(){
      return {frequency:{},connect(){},start(){tones.push(this.frequency.value)},stop(){}}
    }
    createGain(){
      return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}
    }
  }
  const settings = {keyboardSound:true,effectSound:false,effectVolume:30}
  const sound = useKeySounds(settings)
  sound(false)
  sound(true)
  assert.deepEqual(tones, [980])
  pagehide()
  assert.equal(contexts[0].closed, true)

  settings.effectSound=true
  sound(true)
  assert.equal(contexts.length, 2)
  assert.deepEqual(tones, [980,215])
  settings.effectVolume=0
  sound(false)
  assert.deepEqual(tones, [980,215])
  pagehide()
})

test('speaker labels stay silent in sentence and passage playback without shifting highlights', t => {
  const queue=[], highlighted=[]
  globalThis.window={addEventListener(){},speechSynthesis:{
    getVoices:()=>[{voiceURI:'system',lang:'en-US',localService:true}],
    addEventListener(){},cancel(){},speak:u=>queue.push(u)
  }}
  globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
  const settings={voice:'system',articleSound:true,articleSoundSpeed:1,articleSoundVolume:100,speakerLabels:true}
  const audio=usePlaySentenceAudio(settings)
  t.after(audio.stop)
  audio.playSentenceAudio({sentence:'MAN: Hello. ~MRS. WILLIAMS: Hi.'})
  assert.equal(queue.shift().text,'Hello. Hi.')
  audio.playSentenceAudio({sentence:'MAN:'})
  let ends=0
  const play=sentences=>audio.playPassage({sentences,from:1,onsentence:i=>highlighted.push(i),ended:()=>ends++})
  play(['Earlier.','DOCTOR:', 'MAN: Hello.', 'WOMAN:', 'NOTE: Keep this.', 'MAN:'])
  assert.deepEqual(queue.map(u=>u.text),['Hello.','NOTE: Keep this.'])
  for(const u of queue){u.onstart();u.onend()}
  assert.deepEqual(highlighted,[2,4])
  play(['Earlier.','MAN:'])
  assert.equal(ends,2)
  settings.speakerLabels=false
  audio.playSentenceAudio({sentence:'MAN: Hello.'})
  assert.equal(queue.at(-1).text,'MAN: Hello.')
})
