// Kokoro-82M neural speech in a module worker, so synthesis never blocks typing.
// The ONNX runtime, the model and the voice files are downloaded once and kept in a local cache.
import {KokoroTTS} from 'kokoro-js'
import {env, fileCache, loadRuntime, answered} from './worker-cache.js'

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'
// Threads need SharedArrayBuffer, which only cross-origin-isolated pages get.
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1

// kokoro-js opens caches.open('kokoro-voices') for voice files.
Object.defineProperty(self, 'caches', {value: {open: async () => fileCache}, configurable: true})

let model
function load() {
  return model ??= loadRuntime().then(() => {
    const files = new Map()
    let shown = -1
    return KokoroTTS.from_pretrained(MODEL, {
      dtype: 'q8', device: 'wasm',
      progress_callback(p) {
        if (p.status !== 'progress' || !p.total) return
        files.set(p.file, [p.loaded, p.total])
        let loaded = 0, total = 0
        for (const [l, t] of files.values()) { loaded += l; total += t }
        // The small files arrive first and would show 100% before the model starts.
        if (total < 1e7) return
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

// The page keeps the queue (src/natural.js) and hands over one sentence at a time.
let turn = Promise.resolve()
function warm(tts) {
  // The first inference compiles slow paths. Do it before the reader asks.
  return tts.generate('Ready.', {voice: 'af_heart'})
}
async function speak(job) {
  try {
    const tts = await load()
    const out = await tts.generate(job.text, {voice: job.voice, speed: job.speed})
    const audio = out.audio
    self.postMessage({type: 'audio', id: job.id, audio, rate: out.sampling_rate}, [audio.buffer])
  } catch (err) {
    self.postMessage({type: 'error', id: job.id, message: String(err?.message || err)})
  }
}
self.onmessage = ({data}) => {
  if (answered(data)) return
  if (data.type === 'load') {
    turn = turn.then(load).then(warm).then(() => self.postMessage({type: 'loaded'}),
      err => self.postMessage({type: 'load-failed', message: String(err?.message || err)}))
  } else if (data.type === 'speak') {
    turn = turn.then(() => speak(data.job))
  }
}
