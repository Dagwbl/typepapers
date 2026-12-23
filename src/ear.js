import {reactive, computed} from 'vue'
import {answerCache, stored} from './model-files.js'
import {MODEL_FILES} from './listener-models.js'

// Listens with the plugin's own recognizer, so no window of the system's dictation appears.
// On Windows and Mac the reader can choose the system's dictation instead (Settings, Speech).
export const system = /Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : ''
export const listensItself = options => system ? options?.listenWith !== 'system' : !!navigator.mediaDevices?.getUserMedia

// state: off, offer (needs its one-time download), downloading, starting, on, finishing or failed.
// asking: macOS is asking whether the microphone may be used.
// blocked: the computer refused the microphone, which only its own settings can change.
export const ear = reactive({state: 'off', percent: 0, level: 0, error: '', blocked: false, asking: false})
export const earSetup = computed(() => ['offer', 'downloading'].includes(ear.state) || ear.state === 'failed' && ear.blocked)
const NAP = 3 * 60000  // the microphone is not left on when nobody speaks

let worker, loaded = false, asked = false, wish = null, mic = null, round = 0, muted = false, unmute, heardAt = 0, ended = null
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
    else if (data.type === 'pauses' && data.round === round) wish?.pauses?.(data.pauses)
    else if (data.type === 'ended' && data.round === round) ended?.()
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
  ear.blocked = false
  ear.state = 'failed'
}
function close() {
  mic?.close()
  mic = null
  ear.level = 0
  round++
  worker?.postMessage({type: 'stop'})
  ended?.()
}
// Coming back from the system's settings starts listening again.
function awaitReturn() {
  window.top.addEventListener('focus', () => { if (wish && ear.blocked && ear.state === 'failed') open() }, {once: true})
}
// The plugin's part outside the page (addon/bootstrap.js) opens the microphone on Windows and Mac, because Zotero may
// not or cannot do it there. It also knows the privacy settings of Windows, which gives silence instead of an error.
let plugin = null
export function connectMicrophone(microphone) { plugin = microphone }
const blockedBySystem = () => ['off', 'desktop-off'].includes(plugin?.access?.())

// Both ways to open a microphone give {rate, close} and pass on its sound.
async function openMicrophone(onSound, onEnd, onAsk) {
  if (blockedBySystem()) throw new DOMException('Off in the settings of Windows', 'NotAllowedError')
  if (plugin?.open) return plugin.open(onSound, onEnd, onAsk)
  // Asking for the microphone here would make macOS close Zotero.
  if (system === 'mac') throw new Error('no way to open the microphone')
  let stream, audio
  const close = () => {
    stream?.getTracks().forEach(t => { t.onended = null; t.stop() })
    audio?.close()
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: false}})
    audio = new AudioContext()
    await audio.audioWorklet.addModule(new URL('microphone.js', document.baseURI))
    if (audio.state === 'suspended') await audio.resume()
  } catch (err) { close(); throw err }
  const tap = new AudioWorkletNode(audio, 'typepapers-microphone', {numberOfOutputs: 0})
  tap.port.onmessage = ({data}) => onSound(data)
  audio.createMediaStreamSource(stream).connect(tap)
  stream.getTracks()[0].onended = onEnd
  return {rate: audio.sampleRate, close}
}
async function open() {
  const mine = ++round
  ear.state = 'starting'
  ear.asking = false
  connect()
  worker.postMessage({type: 'load'})
  let opened
  // A sound system that does not answer would leave the page waiting.
  const slow = setTimeout(() => { if (mine === round && ear.state === 'starting') { round++; ear.error = 'The microphone did not answer.'; ear.blocked = false; ear.state = 'failed' } }, 15000)
  try {
    opened = await openMicrophone(sound => { if (mic && mic === opened) hear(sound) }, () => {
      if (mic !== opened) return
      close()
      ear.error = 'The microphone was disconnected.'
      ear.blocked = false
      ear.state = 'failed'
    }, () => {
      clearTimeout(slow)
      if (mine === round) ear.asking = true
    })
  } catch (err) {
    if (mine !== round) return
    console.warn('Type Papers microphone', err)
    ear.error = err.name === 'NotFoundError' ? 'No microphone was found.'
      : err.name === 'NotAllowedError' ? 'Your computer did not let Type Papers use the microphone.'
      : 'The microphone could not be used.'
    ear.blocked = err.name === 'NotAllowedError'
    if (ear.blocked) awaitReturn()
    ear.state = 'failed'
    return
  } finally {
    clearTimeout(slow)
    if (mine === round || !wish) ear.asking = false
  }
  if (mine !== round || !worker) { opened.close(); return }
  mic = opened
  worker.postMessage({type: 'start', round, rate: mic.rate})
  worker.postMessage({type: 'expect', sentences: wish?.expect || []})
  heardAt = Date.now()
  ear.state = 'on'
}
function hear(sound) {
  if (muted) return
  let sum = 0
  for (const x of sound) sum += x * x
  ear.level = Math.max(Math.min(1, Math.sqrt(sum / sound.length) * 9), ear.level * .8)
  worker.postMessage({type: 'sound', round, sound})
  if (Date.now() - heardAt > NAP) stopEar()
}

// text(all) receives everything heard since the start, or since forgetEar. It may still change.
// expect: the sentences you may be saying, which help with technical terms.
// pauses(list) receives the seconds of every pause of two seconds or more, up to now.
export async function startEar({text, expect = [], pauses}) {
  const mine = wish = {text, expect, pauses}
  if (ear.state === 'downloading') return
  if (mic) close()
  if (!loaded && !asked && !await stored(MODEL_FILES)) { if (wish === mine) ear.state = 'offer'; return }
  if (wish === mine) await open()
}
export function stopEar() {
  stopDictation()
  wish = null
  close()
  // A download goes on, so that it is ready the next time.
  if (ear.state !== 'downloading') ear.state = 'off'
}
// Closes the microphone, but first writes down everything that was said until now.
export async function finishEar() {
  if (mic && worker) {
    mic.close()
    mic = null
    ear.level = 0
    ear.state = 'finishing'
    await new Promise(done => {
      ended = done
      worker.postMessage({type: 'end', round})
      setTimeout(done, 20000)
    })
    ended = null
  }
  stopEar()
}
export function downloadEar() {
  asked = true
  ear.percent = 0
  ear.state = 'downloading'
  connect()
  worker.postMessage({type: 'load'})
}

// The computer's own dictation writes into the field with the focus.
// state: off, starting, on, or ended when it does not listen any more, as the Mac's after a silence.
export const dictation = reactive({state: 'off'})
let computer = null, watching
export async function startDictation(bridge) {
  stopDictation(true)
  const mine = computer = bridge
  dictation.state = 'starting'
  const on = !!await bridge.dictate?.()
  if (computer !== mine) return
  // Only the Mac tells whether it listens. It may also start later, once the reader has turned dictation on.
  const known = () => bridge.dictating?.() ?? null
  const follow = () => { dictation.state = known() ? 'on' : 'ended' }
  if (known() === null) { dictation.state = on ? 'on' : 'off'; return }
  follow()
  watching = setInterval(follow, 400)
}
function stopDictation(again) {
  clearInterval(watching)
  if (computer && !again) computer.stopDictation?.()
  computer = null
  dictation.state = 'off'
}
export function retryEar() { return wish ? startEar(wish) : (ear.state = 'off') }
export function expectEar(sentences) {
  if (!wish) return
  wish.expect = sentences
  worker?.postMessage({type: 'expect', sentences})
}
export function forgetEar() {
  if (mic) worker.postMessage({type: 'start', round: ++round, rate: mic.rate})
}
// The plugin's own voice should not be written down.
export function muteEar(on) {
  clearTimeout(unmute)
  if (on) { muted = true; ear.level = 0 } else unmute = setTimeout(() => { muted = false }, 300)
}
