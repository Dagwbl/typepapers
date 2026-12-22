import {ref} from 'vue'
import {trimSilence} from './passage.mjs'

// Optional Kokoro neural voices. Values in settings.voice start with "kokoro:".
export const NATURAL_PREFIX = 'kokoro:'
export const NATURAL_VOICES = [
  ['af_heart', 'Heart · US female'],
  ['af_bella', 'Bella · US female'],
  ['af_nicole', 'Nicole · US female, soft'],
  ['am_michael', 'Michael · US male'],
  ['am_fenrir', 'Fenrir · US male'],
  ['bf_emma', 'Emma · UK female'],
  ['bm_george', 'George · UK male'],
  ['bm_fable', 'Fable · UK male'],
]
export const isNatural = voice => typeof voice === 'string' && voice.startsWith(NATURAL_PREFIX)

const status = ref(''), percent = ref(0)
// Downloading means the model is not on this computer yet. Loading it from disk takes only seconds.
const downloading = ref(false), ready = ref(false)
let waiting = []  // Callers of loadNatural, until the voice is ready.
function settle(error) {
  const calls = waiting
  waiting = []
  for (const {resolve, reject} of calls) error ? reject(error) : resolve()
}
const clips = new Map()  // Recent sentences, so repeats and replays start at once.
const requests = new Map()
let nextId = 0

// Queued clips, in the order they will be needed. A worker holds one job at a
// time. Read-aloud adds a second worker, because one sentence can take almost
// as long to make as to hear. The page gets no shared memory for threads.
let queue = [], workers = [], boosted = false, shrink

function connect() {
  if (workers.length) return
  addWorker()
  window.addEventListener('pagehide', () => { for (const w of workers) w.worker.terminate() }, {once: true})
}
function addWorker() {
  const slot = {worker: new Worker(new URL('kokoro/worker.js', document.baseURI), {type: 'module'}), ready: false, job: null}
  workers.push(slot)
  slot.worker.onmessage = ({data}) => {
    if (data.type === 'cache') { answerCache(slot.worker, data); return }
    if (data.type === 'progress') {
      percent.value = Math.floor(100 * data.loaded / data.total)
      status.value = `Downloading natural voice (one time) · ${percent.value}%`
      return
    }
    if (data.type === 'loaded') return settle()
    if (data.type === 'load-failed') { if (!slot.ready) { status.value = ''; downloading.value = false } return settle(new Error(data.message)) }
    if (data.type === 'ready') { slot.ready = ready.value = true; downloading.value = false; status.value = ''; grow(); return }
    if (slot.job?.id !== data.id) return
    slot.job = null
    if (data.type === 'error' && !slot.ready) downloading.value = false
    const request = requests.get(data.id)
    requests.delete(data.id)
    if (data.type === 'audio') request?.resolve({audio: trimSilence(data.audio, data.rate), rate: data.rate})
    else request?.reject(new Error(data.message))
    pump()
  }
  slot.worker.onerror = event => {
    event.preventDefault?.()
    slot.worker.terminate()
    workers = workers.filter(w => w !== slot)
    if (workers.length) {
      // The extra worker failed, for example for lack of memory. Carry on with one.
      boosted = false
      if (slot.job) queue.unshift(slot.job)
      return pump()
    }
    const reason = new Error(event.message || 'The speech worker could not start.')
    for (const r of requests.values()) r.reject(reason)
    requests.clear()
    queue = []
    status.value = ''
    downloading.value = ready.value = false
    settle(reason)
  }
}
function pump() {
  for (const slot of workers) {
    if (slot.job || !queue.length) continue
    slot.job = queue.shift()
    slot.worker.postMessage({type: 'speak', job: slot.job})
  }
}
function grow() {
  // Only after the first worker is ready, so the voice is never downloaded twice.
  if (boosted && workers.length === 1 && workers[0].ready && navigator.hardwareConcurrency >= 4) {
    addWorker()
    pump()
  }
}
// Read-aloud turns the second worker on. It is released a while after reading ends.
export function boost(on) {
  clearTimeout(shrink)
  if (on) { boosted = true; connect(); return grow() }
  shrink = setTimeout(() => {
    boosted = false
    const [first, ...extra] = workers
    for (const slot of extra) {
      slot.worker.terminate()
      if (slot.job) queue.unshift(slot.job)
    }
    if (first) { workers = [first]; pump() }
  }, 60000)
}

// Model and voice files live in the Zotero profile, read through IOUtils.
// Without IOUtils (a plain browser) nothing is stored and files download again.
const store = globalThis.IOUtils && globalThis.PathUtils?.profileDir
  ? PathUtils.join(PathUtils.profileDir, 'typepapers-kokoro') : null
async function fileFor(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))
  return PathUtils.join(store, Array.from(hash, b => b.toString(16).padStart(2, '0')).join(''))
}
async function answerCache(worker, {op, id, key, data}) {
  let reply = null
  try {
    if (store && op === 'get') {
      const path = await fileFor(key)
      if (await IOUtils.exists(path)) reply = (await IOUtils.read(path)).buffer
    } else if (store && op === 'put') {
      const path = await fileFor(key)
      await IOUtils.makeDirectory(store, {ignoreExisting: true})
      await IOUtils.write(path, new Uint8Array(data), {tmpPath: path + '.part'})
    }
  } catch (err) {
    console.warn('Type Papers natural voice cache', err)
    reply = null
  }
  if (op === 'get' && !reply && key.endsWith('.onnx')) {
    downloading.value = true
    status.value = 'Downloading natural voice (one time)'
  }
  worker.postMessage({type: 'cache-reply', id, data: reply}, reply ? [reply] : [])
}

// Split at clause breaks so the first part of a long sentence plays sooner.
// Commas inside numbers (1,000) stay. Very short pieces join their neighbour.
export function splitClauses(text) {
  const pieces = text.split(/(?<=[;:\u2013\u2014]|,(?!\d))\s+/)
  const out = []
  let current = ''
  for (const piece of pieces) {
    current = current ? current + ' ' + piece : piece
    if (current.length >= 40) { out.push(current); current = '' }
  }
  if (current) {
    if (out.length && current.length < 25) out[out.length - 1] += ' ' + current
    else out.push(current)
  }
  return out.length ? out : [text]
}

// Whole sentences sound best. The model reads about 500 sounds at most, so only
// very long sentences are split, at clause breaks when there are any.
export function splitLong(text, max = 320) {
  if (text.length <= max) return [text]
  const out = []
  let current = ''
  for (const clause of splitClauses(text)) for (const piece of clause.length > max ? clause.split(/(?<=\s)/) : [clause]) {
    const joined = clause.length > max ? current + piece : current ? current + ' ' + piece : piece
    if (current && joined.length > max) { out.push(current.trim()); current = piece } else current = joined
  }
  if (current.trim()) out.push(current.trim())
  return out
}

// Returns the cached parts for a sentence, creating jobs for a new one.
function parts(text, voice, speed, fresh, split = splitLong) {
  const key = voice + '|' + speed + '|' + text
  let clip = clips.get(key)
  if (clip) {
    clips.delete(key)
    clips.set(key, clip)
    return clip
  }
  clip = split(text).map(part => {
    const id = ++nextId
    const promise = new Promise((resolve, reject) => requests.set(id, {resolve, reject}))
    fresh.push({id, text: part, voice: voice.slice(NATURAL_PREFIX.length), speed})
    return {id, promise}
  })
  clips.set(key, clip)
  for (const {promise} of clip) promise.catch(() => { if (clips.get(key) === clip) clips.delete(key) })
  while (clips.size > 24) clips.delete(clips.keys().next().value)
  return clip
}

// Audio for a sentence the reader is waiting for: one promise per part, in order.
// It goes to the front of the queue. With quick, a sentence that was not prepared
// is made clause by clause, so its first words are heard sooner.
export function synthesize(text, voice, speed, quick = true) {
  const fresh = [], clip = parts(text, voice, speed, fresh, quick ? splitClauses : splitLong)
  connect()
  if (!workers[0].ready) status.value ||= 'Loading natural voice…'
  const ids = clip.map(c => c.id)
  const mine = queue.filter(job => ids.includes(job.id)).concat(fresh)
  queue = [...mine.map(job => ({...job, urgent: true})),
    ...queue.filter(job => !ids.includes(job.id)).map(job => ({...job, urgent: false}))]
  pump()
  return clip.map(c => c.promise)
}

// Prepare sentences in the background. A new call replaces the previous batch.
// With quick, the first one is made clause by clause, as it may be wanted at any moment.
export function prepare(texts, voice, speed, quick = false) {
  if (!isNatural(voice)) return
  const fresh = [], keep = []
  texts.forEach((text, i) => {
    if (text) for (const c of parts(text, voice, speed, fresh, quick && !i ? splitClauses : splitLong)) keep.push(c.id)
  })
  connect()
  const all = queue.concat(fresh), urgent = all.filter(job => job.urgent)
  const wanted = [...new Set(keep)].map(id => all.find(job => job.id === id && !job.urgent)).filter(Boolean)
  queue = [...urgent, ...wanted]
  for (const job of all) if (!queue.includes(job)) {
    requests.get(job.id)?.reject(new Error('dropped'))
    requests.delete(job.id)
  }
  pump()
}

// Load the model and run one short inference before the first sentence.
export function warmUp(voice) {
  if (!isNatural(voice)) return
  connect()
  workers[0].worker.postMessage({type: 'load'})
}

// Download the voice if needed and get it ready, while another voice keeps reading.
export function loadNatural() {
  return new Promise((resolve, reject) => {
    waiting.push({resolve, reject})
    if (waiting.length > 1) return
    percent.value = 0
    connect()
    workers[0].worker.postMessage({type: 'load'})
  })
}

// Read-aloud has its own audio clock, so pausing it never affects single words.
export function passageOutput(volume) {
  const audio = new AudioContext(), gain = audio.createGain()
  gain.gain.value = volume
  gain.connect(audio.destination)
  return {
    now: () => audio.currentTime,
    seconds: clip => clip.audio.length / clip.rate,
    play(clip, at) {
      const buffer = audio.createBuffer(1, clip.audio.length, clip.rate)
      buffer.copyToChannel(clip.audio, 0)
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(gain)
      source.start(at)
      return () => { try { source.stop() } catch { /* Already stopped. */ } }
    },
    setVolume(value) { gain.gain.value = value },
    pause: () => audio.suspend(),
    resume: () => audio.resume(),
    close: () => audio.close(),
  }
}

// A short recording of the first natural voice, so it can be heard before the download.
let sample
export async function playSample(volume, onended) {
  context ??= new AudioContext()
  sample ??= fetch(new URL('voices/heart.mp3', document.baseURI)).then(r => r.arrayBuffer())
    .then(data => context.decodeAudioData(data)).then(b => ({audio: b.getChannelData(0), rate: b.sampleRate}))
    .catch(err => { sample = null; throw err })
  return playClip(await sample, volume, onended)
}

let context
export function playClip({audio, rate}, volume, onended) {
  context ??= new AudioContext()
  if (context.state === 'suspended') context.resume()
  const buffer = context.createBuffer(1, audio.length, rate)
  buffer.copyToChannel(audio, 0)
  const source = context.createBufferSource(), gain = context.createGain()
  source.buffer = buffer
  gain.gain.value = volume
  source.connect(gain).connect(context.destination)
  source.onended = onended
  source.start()
  return () => { source.onended = null; try { source.stop() } catch { /* Already stopped. */ } }
}

export const naturalStatus = status, naturalPercent = percent, naturalDownloading = downloading, naturalReady = ready
