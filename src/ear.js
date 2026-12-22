import {reactive} from 'vue'
import {answerCache, stored} from './model-files.js'
import {MODEL_FILES} from './listener-models.js'

// Listens with the plugin's own recognizer, so no window of the system's dictation appears.
// Zotero for Mac has no permission to use the microphone. There the system's dictation is used.
// On Windows the reader can choose the system's dictation too (Settings, Speech).
export const system = /Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : ''
export const listensItself = options => system !== 'mac' && !!navigator.mediaDevices?.getUserMedia
  && !(system === 'win' && options?.listenWith === 'system')

// state: off, offer (needs its one-time download), downloading, starting, on or failed.
export const ear = reactive({state: 'off', percent: 0, level: 0, error: ''})
const NAP = 3 * 60000  // the microphone is not left on when nobody speaks

let worker, loaded = false, asked = false, wish = null, mic = null, round = 0, muted = false, unmute, heardAt = 0
function connect() {
  if (worker) return
  worker = new Worker(new URL('listener/worker.js', document.baseURI), {type: 'module'})
  worker.onmessage = ({data}) => {
    if (data.type === 'cache') answerCache(worker, data)
    else if (data.type === 'progress') ear.percent = data.percent
    else if (data.type === 'ready') {
      loaded = true
      if (ear.state === 'downloading') { ear.state = 'off'; if (wish) open() }
    } else if (data.type === 'failed') fail(loaded ? 'Listening stopped working.' : 'The speech model could not be loaded. Check your connection and try again.', data.message)
    else if (data.type === 'text' && data.round === round && wish) { heardAt = Date.now(); wish.text(data.text) }
  }
  worker.onerror = event => { event.preventDefault?.(); fail('The speech model could not start.', event.message) }
  addEventListener('pagehide', () => { close(); worker?.terminate() }, {once: true})
}
function fail(error, detail) {
  console.warn('Type Papers listening', error, detail)
  close()
  worker?.terminate()
  worker = null
  loaded = asked = false
  ear.error = error
  ear.state = 'failed'
}
function close() {
  mic?.stream.getTracks().forEach(t => { t.onended = null; t.stop() })
  mic?.audio.close()
  mic = null
  ear.level = 0
  round++
  worker?.postMessage({type: 'stop'})
}
async function open() {
  const mine = ++round
  ear.state = 'starting'
  connect()
  worker.postMessage({type: 'load'})
  let stream, audio
  // A sound system that does not answer would leave the page waiting.
  const slow = setTimeout(() => { if (mine === round && ear.state === 'starting') { round++; ear.error = 'The microphone did not answer.'; ear.state = 'failed' } }, 15000)
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: false}})
    audio = new AudioContext()
    await audio.audioWorklet.addModule(new URL('microphone.js', document.baseURI))
    if (audio.state === 'suspended') await audio.resume()
  } catch (err) {
    stream?.getTracks().forEach(t => t.stop())
    audio?.close()
    if (mine !== round) return
    console.warn('Type Papers microphone', err)
    ear.error = err.name === 'NotFoundError' ? 'No microphone was found.'
      : err.name === 'NotAllowedError' ? 'Zotero may not use the microphone. Allow it for desktop apps in the privacy settings of your system.'
      : 'The microphone could not be used.'
    ear.state = 'failed'
    return
  } finally { clearTimeout(slow) }
  if (mine !== round || !worker) { stream.getTracks().forEach(t => t.stop()); audio.close(); return }
  mic = {stream, audio}
  worker.postMessage({type: 'start', round, rate: audio.sampleRate})
  worker.postMessage({type: 'expect', sentences: wish?.expect || []})
  const tap = new AudioWorkletNode(audio, 'typepapers-microphone', {numberOfOutputs: 0})
  tap.port.onmessage = ({data}) => {
    if (mic?.audio !== audio || muted) return
    let sum = 0
    for (const x of data) sum += x * x
    ear.level = Math.max(Math.min(1, Math.sqrt(sum / data.length) * 9), ear.level * .8)
    worker.postMessage({type: 'sound', round, sound: data}, [data.buffer])
    if (Date.now() - heardAt > NAP) stopEar()
  }
  audio.createMediaStreamSource(stream).connect(tap)
  stream.getTracks()[0].onended = () => { close(); ear.error = 'The microphone was disconnected.'; ear.state = 'failed' }
  heardAt = Date.now()
  ear.state = 'on'
}

// text(all) receives everything heard since the start, or since forgetEar. It may still change.
// expect: the sentences you may be saying, which help with technical terms.
export async function startEar({text, expect = []}) {
  const mine = wish = {text, expect}
  if (ear.state === 'downloading') return
  if (mic) close()
  if (!loaded && !asked && !await stored(MODEL_FILES)) { if (wish === mine) ear.state = 'offer'; return }
  if (wish === mine) await open()
}
export function stopEar() {
  wish = null
  close()
  // A download goes on, so that it is ready the next time.
  if (ear.state !== 'downloading') ear.state = 'off'
}
export function downloadEar() {
  asked = true
  ear.percent = 0
  ear.state = 'downloading'
  connect()
  worker.postMessage({type: 'load'})
}
export function retryEar() { return wish ? startEar(wish) : (ear.state = 'off') }
export function expectEar(sentences) {
  if (!wish) return
  wish.expect = sentences
  worker?.postMessage({type: 'expect', sentences})
}
export function forgetEar() {
  if (mic) worker.postMessage({type: 'start', round: ++round, rate: mic.audio.sampleRate})
}
// The plugin's own voice should not be written down.
export function muteEar(on) {
  clearTimeout(unmute)
  if (on) { muted = true; ear.level = 0 } else unmute = setTimeout(() => { muted = false }, 300)
}
