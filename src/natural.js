import {ref} from 'vue'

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

const status = ref('')
let worker, ready = false, requests = new Map(), nextId = 0
const clips = new Map()  // Recent sentences, so repeats and replays start at once.

function connect() {
  if (worker) return worker
  worker = new Worker(new URL('kokoro/worker.js', document.baseURI), {type: 'module'})
  worker.onmessage = ({data}) => {
    if (data.type === 'cache') { answerCache(data); return }
    if (data.type === 'progress') {
      status.value = `Downloading natural voice (one time) · ${Math.floor(100 * data.loaded / data.total)}%`
      return
    }
    if (data.type === 'ready') { ready = true; status.value = ''; return }
    const request = requests.get(data.id)
    if (!request) return
    requests.delete(data.id)
    if (data.type === 'audio') request.resolve({audio: data.audio, rate: data.rate})
    else request.reject(new Error(data.message))
  }
  worker.onerror = event => {
    event.preventDefault?.()
    const reason = new Error(event.message || 'The speech worker could not start.')
    for (const r of requests.values()) r.reject(reason)
    requests.clear()
    worker = null
  }
  window.addEventListener('pagehide', () => worker?.terminate(), {once: true})
  return worker
}

// Model and voice files live in the Zotero profile, read through IOUtils.
// Without IOUtils (a plain browser) nothing is stored and files download again.
const store = globalThis.IOUtils && globalThis.PathUtils?.profileDir
  ? PathUtils.join(PathUtils.profileDir, 'typepapers-kokoro') : null
async function fileFor(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))
  return PathUtils.join(store, Array.from(hash, b => b.toString(16).padStart(2, '0')).join(''))
}
async function answerCache({op, id, key, data}) {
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
  worker?.postMessage({type: 'cache-reply', id, data: reply}, reply ? [reply] : [])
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

// Returns the cached parts for a sentence, creating requests for a new one.
function parts(text, voice, speed, fresh) {
  const key = voice + '|' + speed + '|' + text
  let clip = clips.get(key)
  if (clip) {
    clips.delete(key)
    clips.set(key, clip)
    return clip
  }
  clip = splitClauses(text).map(part => {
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
export function synthesize(text, voice, speed) {
  const fresh = [], clip = parts(text, voice, speed, fresh)
  if (!ready) status.value ||= 'Loading natural voice…'
  connect().postMessage({type: 'speak', ids: clip.map(c => c.id), jobs: fresh})
  return clip.map(c => c.promise)
}

// Prepare sentences in the background. A new call replaces the previous batch.
export function prepare(texts, voice, speed) {
  if (!isNatural(voice)) return
  const fresh = [], keep = []
  for (const text of texts) if (text) for (const c of parts(text, voice, speed, fresh)) keep.push(c.id)
  connect().postMessage({type: 'prepare', jobs: fresh, keep})
}

// Load the model and run one short inference before the first sentence.
export function warmUp(voice) {
  if (isNatural(voice)) connect().postMessage({type: 'load'})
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

export const naturalStatus = status
