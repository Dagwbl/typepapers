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

export function synthesize(text, voice, speed) {
  const key = voice + '|' + speed + '|' + text
  if (clips.has(key)) {
    const clip = clips.get(key)
    clips.delete(key)
    clips.set(key, clip)
    return clip
  }
  const clip = new Promise((resolve, reject) => {
    const id = ++nextId
    requests.set(id, {resolve, reject})
    if (!ready) status.value ||= 'Loading natural voice…'
    connect().postMessage({type: 'speak', id, text, voice: voice.slice(NATURAL_PREFIX.length), speed})
  })
  clips.set(key, clip)
  clip.catch(() => clips.delete(key))
  while (clips.size > 24) clips.delete(clips.keys().next().value)
  return clip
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
