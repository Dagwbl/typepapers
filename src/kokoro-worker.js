// Kokoro-82M neural speech in a module worker, so synthesis never blocks typing.
// The ONNX runtime WebAssembly ships in the add-on. Model and voice files are
// downloaded once from Hugging Face and kept in a local cache.
import {KokoroTTS} from 'kokoro-js'
import {env} from '@huggingface/transformers'

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'
const onnx = env.backends.onnx
onnx.wasm.wasmPaths = new URL('./', self.location.href).href
onnx.wasm.numThreads = 1
onnx.wasm.proxy = false
env.allowLocalModels = false

// Some privileged contexts expose no Cache API. IndexedDB keeps the files instead.
function idbCache() {
  let db
  const open = () => db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('typepapers-kokoro', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  const run = (mode, fn) => open().then(d => new Promise((resolve, reject) => {
    const tx = d.transaction('files', mode), req = fn(tx.objectStore('files'))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
  }))
  return {
    async match(key) {
      try {
        const data = await run('readonly', s => s.get(String(key)))
        return data ? new Response(data) : undefined
      } catch { return undefined }
    },
    async put(key, response) {
      try {
        const data = await response.arrayBuffer()
        await run('readwrite', s => s.put(data, String(key)))
      } catch { /* Not cached. The file downloads again next time. */ }
    },
  }
}

async function chooseCache() {
  try {
    await caches.open('typepapers-probe')
    return
  } catch { /* Fall back to IndexedDB. */ }
  env.useBrowserCache = false
  env.useCustomCache = true
  env.customCache = idbCache()
  // kokoro-js reads voice files through the global Cache API.
  Object.defineProperty(self, 'caches', {value: {open: async () => env.customCache}, configurable: true})
}

let model
function load() {
  return model ??= chooseCache().then(() => {
    const files = new Map()
    let shown = -1
    return KokoroTTS.from_pretrained(MODEL, {
      dtype: 'q8', device: 'wasm',
      progress_callback(p) {
        if (p.status !== 'progress' || !p.total) return
        files.set(p.file, [p.loaded, p.total])
        let loaded = 0, total = 0
        for (const [l, t] of files.values()) { loaded += l; total += t }
        const percent = Math.floor(100 * loaded / total)
        if (percent !== shown) self.postMessage({type: 'progress', loaded, total})
        shown = percent
      },
    })
  }).then(tts => {
    self.postMessage({type: 'ready'})
    return tts
  }, err => {
    model = null
    throw err
  })
}

// One request at a time keeps memory flat. Requests queue in order.
let queue = Promise.resolve()
self.onmessage = ({data}) => {
  if (data.type === 'load') { load().catch(() => {}); return }
  if (data.type !== 'speak') return
  queue = queue.then(async () => {
    try {
      const tts = await load()
      const out = await tts.generate(data.text, {voice: data.voice, speed: data.speed})
      const audio = out.audio
      self.postMessage({type: 'audio', id: data.id, audio, rate: out.sampling_rate}, [audio.buffer])
    } catch (err) {
      self.postMessage({type: 'error', id: data.id, message: String(err?.message || err)})
    }
  })
}
