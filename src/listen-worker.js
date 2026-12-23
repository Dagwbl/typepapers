// Writes down speech on this computer, in a module worker so listening never blocks the page.
// The page sends microphone sound. While someone speaks, the open stretch is recognized again
// and again, so words appear early and may still change. After a pause it is final.
import {MoonshineForConditionalGeneration, AutoModel, AutoProcessor, AutoTokenizer, Tensor, LogitsProcessor, LogitsProcessorList} from '@huggingface/transformers'
import {env, answered} from './worker-cache.js'
import {resampler, segmenter, pauseCounter, continuations, looping, withoutNumbering, RATE, FRAME} from './hearing.mjs'
import {SPEECH, VOICE} from './listener-models.js'

const onnx = env.backends.onnx
onnx.wasm.wasmPaths = new URL('../kokoro/', self.location.href).href  // the runtime is shared with the natural voices
onnx.wasm.numThreads = 1
onnx.wasm.proxy = false

let models
function load() {
  return models ??= (async () => {
    const files = new Map()
    let shown = -1
    const progress_callback = p => {
      if (p.status !== 'progress' || !p.total) return
      files.set(p.name + p.file, [p.loaded, p.total])
      let loaded = 0, total = 0
      for (const [l, t] of files.values()) { loaded += l; total += t }
      if (total < 4e7) return  // The small files arrive first and would show 100%.
      const percent = Math.floor(100 * loaded / total)
      if (percent > shown) self.postMessage({type: 'progress', percent: shown = percent})
    }
    const options = {device: 'wasm', progress_callback}
    const [speech, processor, tokenizer, voice] = await Promise.all([
      MoonshineForConditionalGeneration.from_pretrained(SPEECH, {...options, dtype: 'q8'}),
      AutoProcessor.from_pretrained(SPEECH, {progress_callback}),
      AutoTokenizer.from_pretrained(SPEECH, {progress_callback}),
      AutoModel.from_pretrained(VOICE, {...options, dtype: 'fp32', config: {model_type: 'custom'}}),
    ])
    return {speech, processor, tokenizer, voice, starts: id => tokenizer.model.vocab[id]?.startsWith('▁')}
  })().then(m => { self.postMessage({type: 'ready'}); return m }, err => { models = null; throw err })
}

// Leans towards the words on the page. Tested with other words spoken instead: at 3 none of them
// passed as the expected ones, at 4 some did.
const LEAN = 3
class Expect extends LogitsProcessor {
  constructor(rest) { super(); Object.assign(this, rest) }
  _call(ids, logits) {
    const scores = logits[0].data, heard = ids[0].slice(1).map(Number)  // the first piece only starts the decoder
    if (looping(heard)) scores[this.end] = Infinity
    for (const id of continuations(heard, this.expected, this.starts, this.openings)) scores[id] += LEAN
    return logits
  }
}
let expected = [], openings = [], wanted = []
async function recognize(sound) {
  const {speech, processor, tokenizer, starts} = await load()
  if (wanted !== null) {
    const sentences = wanted.map(text => tokenizer.encode(' ' + text.replace(/[‐‑–—]/g, '-'), {add_special_tokens: false}))
    expected = sentences.flat()
    openings = sentences.map(s => s[0])
    wanted = null
  }
  const lean = new LogitsProcessorList()
  lean.push(new Expect({expected, openings, starts, end: speech.generation_config.eos_token_id}))
  const ids = await speech.generate({...await processor(sound), logits_processor: lean,
    max_new_tokens: Math.ceil(sound.length / RATE * 9) + 4})
  let heard = ids.tolist()[0].slice(1).map(Number)
  if (heard.at(-1) === speech.generation_config.eos_token_id) heard = heard.slice(0, -1)
  heard = heard.slice(0, heard.length - looping(heard))
  return heard.length ? withoutNumbering(tokenizer.decode(heard, {skip_special_tokens: true})) : ''
}

const SR = new Tensor('int64', [BigInt(RATE)], [])
let memory = null
async function voiceIn(frame) {
  const {voice} = await load()
  const {output, stateN} = await voice({input: new Tensor('float32', frame, [1, FRAME]), sr: SR,
    state: memory || new Tensor('float32', new Float32Array(2 * 128), [2, 1, 128])})
  memory = stateN
  return output.data[0]
}

let change, rest = new Float32Array(0), frames = [], written = [], partial = '', tried = 0, busy = false
let pauses = pauseCounter(), ending = false
let round = 0  // a new round forgets everything heard before
const stretch = segmenter()
function forget() {
  round++
  frames = []
  written = []
  partial = ''
  tried = 0
  memory = null
  pauses = pauseCounter()
  ending = false
  rest = new Float32Array(0)
  stretch.reset()
}
function take(chunk) {
  const sound = change(chunk), all = new Float32Array(rest.length + sound.length)
  all.set(rest)
  all.set(sound, rest.length)
  let i = 0
  for (; i + FRAME <= all.length; i += FRAME) frames.push(all.slice(i, i + FRAME))
  rest = all.slice(i)
}
const tell = () => self.postMessage({type: 'text', round, text: [...written, partial].filter(Boolean).join(' ')})
async function work() {
  if (busy) return
  busy = true
  try {
    while (true) {
      const mine = round
      while (frames.length && mine === round) {
        const frame = frames.shift(), last = stretch.last
        const p = await voiceIn(frame)
        if (mine !== round) break
        if (pauses.add(p)) self.postMessage({type: 'pauses', round, pauses: pauses.pauses})
        const sound = stretch.add(frame, p)
        if (!sound) {
          if (!stretch.open && !last) partial = ''
          continue
        }
        // Nothing was said since the last try, so its words are final.
        const text = partial && tried === last && !stretch.open ? partial : await recognize(sound)
        if (mine !== round) break
        written.push(text)
        partial = ''
        tried = 0
        tell()
      }
      if (mine === round && stretch.open && (stretch.last - tried >= 14 || stretch.quiet >= 4 && stretch.last > tried)) {
        const upTo = stretch.last, text = await recognize(stretch.sound())
        if (mine === round) {
          tried = upTo
          partial = text
          tell()
        }
      }
      // The speaker has finished: what is still open will not go on, so it is written down now.
      if (mine === round && ending && !frames.length) {
        if (stretch.open) {
          const text = await recognize(stretch.sound())
          if (mine === round) { written.push(text); partial = ''; tell() }
        }
        if (mine === round) { ending = false; stretch.reset(); self.postMessage({type: 'ended', round}) }
      }
      // Sound that arrived during the work is waiting as messages.
      await new Promise(done => setTimeout(done))
      if (!frames.length && !ending) break
    }
  } catch (err) {
    self.postMessage({type: 'failed', message: String(err?.message || err)})
  }
  busy = false
}
self.onmessage = ({data}) => {
  if (answered(data)) return
  if (data.type === 'load') load().catch(err => self.postMessage({type: 'failed', message: String(err?.message || err)}))
  else if (data.type === 'start') { forget(); round = data.round; change = resampler(data.rate) }
  else if (data.type === 'stop') { forget(); round = -1 }
  else if (data.type === 'end' && data.round === round) { ending = true; work() }
  else if (data.type === 'expect') wanted = data.sentences
  else if (data.type === 'sound' && change && data.round === round) { take(data.sound); work() }
}
