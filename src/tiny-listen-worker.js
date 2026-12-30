import {RATE, resampler} from './hearing.mjs'
import {TINY_FILES} from './listener-models.js'
import {answered, fileCache} from './worker-files.js'

async function verified(bytes, {hash, size}) {
  if (bytes?.length !== size) return false
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') === hash
}
async function asset(file, progress) {
  const cached = await fileCache.match(file.url)
  if (cached) {
    const bytes = new Uint8Array(await cached.arrayBuffer())
    if (await verified(bytes, file)) { progress(bytes.length); return bytes }
  }
  const response = await fetch(file.url)
  if (!response.ok) throw new Error('Download failed: ' + response.status)
  const bytes = new Uint8Array(file.size), reader = response.body.getReader()
  let offset = 0
  try {
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      bytes.set(value, offset)
      offset += value.length
      progress(offset)
    }
  } finally { await reader.cancel() }
  if (offset !== file.size || !await verified(bytes, file)) throw new Error('The download was damaged')
  await fileCache.put(file.url, new Response(bytes))
  return bytes
}
const unzip = async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
const utf8 = new TextDecoder()
let wasm, models, session = 0, round, change, committed, partial, pauses, previousEnd, transcript
const memory = () => new Uint8Array(wasm.memory.buffer)
function string(ptr) {
  if (!ptr) return ''
  const mem = memory(), end = mem.indexOf(0, ptr)
  return utf8.decode(mem.subarray(ptr, end < 0 ? undefined : end))
}
function allocate(size, run) {
  const ptr = wasm.tinyasr_alloc(size)
  if (!ptr) throw new Error('TinyASR ran out of memory')
  try { return run(ptr) } finally { wasm.tinyasr_dealloc(ptr, size) }
}
function put(bytes, run) {
  return allocate(bytes.length, ptr => { memory().set(bytes, ptr); return run(ptr, bytes.length) })
}
function checked(run) {
  return allocate(512, ptr => {
    memory()[ptr] = 0
    const result = run(ptr)
    if (!result) throw new Error(string(ptr) || 'TinyASR could not start')
    return result
  })
}
let loading
function load() {
  return loading ??= (async () => {
    const loaded = TINY_FILES.map(() => 0), total = TINY_FILES.reduce((sum, file) => sum + file.size, 0)
    let shown = 0
    const [runtime, model, vad] = await Promise.all(TINY_FILES.map((file, i) => asset(file, bytes => {
      loaded[i] = bytes
      const percent = Math.floor(100 * loaded.reduce((a, b) => a + b) / total)
      if (percent > shown) self.postMessage({type: 'progress', percent: shown = percent})
    })))
    const {instance} = await WebAssembly.instantiate(runtime, {env: {now: () => performance.now() / 1000}})
    wasm = instance.exports
    const [asr, voice] = await Promise.all([unzip(model), unzip(vad)])
    models = put(asr, (a, n) => put(voice, (v, size) => checked(err => wasm.tinyasr_load(a, n, v, size, err, 512))))
    self.postMessage({type: 'ready'})
  })()
}
function discard() {
  if (session) wasm.tinyasr_session_free(session)
  session = 0
}
function start(data) {
  discard()
  round = data.round
  change = resampler(data.rate)
  committed = []
  partial = []
  pauses = []
  previousEnd = null
  transcript = ''
  const lang = new TextEncoder().encode('en\0')
  session = put(lang, code => checked(err => wasm.tinyasr_session_new(models, code, wasm.tinyasr_clock(), 1, 0, err, 512)))
}
function publish(ptr) {
  const count = pauses.length
  for (const event of JSON.parse(string(ptr) || '[]')) {
    if (event.type === 'commit') {
      for (const word of event.words) {
        if (previousEnd !== null && word.start - previousEnd >= 2) pauses.push(Math.round((word.start - previousEnd) * 10) / 10)
        previousEnd = word.end
        committed.push(word.text)
      }
      partial = []
    } else if (event.type === 'partial') partial = [...event.open, ...event.tail].map(word => word.text)
  }
  if (pauses.length !== count) self.postMessage({type: 'pauses', round, pauses})
  const text = [...committed, ...partial].join(' ')
  if (text !== transcript) self.postMessage({type: 'text', round, text: transcript = text})
}
self.onmessage = async ({data}) => {
  if (answered(data)) return
  try {
    if (data.type === 'load') await load()
    else if (data.type === 'start') start(data)
    else if (data.type === 'stop') discard()
    else if (session && data.round === round) {
      if (data.type === 'sound') {
        const sound = change(data.sound)
        if (sound.length) allocate(sound.byteLength, ptr => {
          new Float32Array(wasm.memory.buffer, ptr, sound.length).set(sound)
          publish(wasm.tinyasr_session_push(session, ptr, sound.length))
        })
      } else if (data.type === 'end') {
        publish(wasm.tinyasr_session_finish(session))
        discard()
        self.postMessage({type: 'ended', round})
      }
    }
  } catch (error) {
    self.postMessage({type: 'failed', message: String(error?.message || error)})
  }
}
