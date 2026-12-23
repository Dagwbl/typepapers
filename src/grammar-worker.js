// Corrects one sentence at a time on this computer, in a module worker so writing never waits for it.
import * as ort from 'onnxruntime-web'
import {AutoTokenizer} from '@huggingface/transformers'
import {env, fileCache, answered} from './worker-cache.js'
import {GRAMMAR, REVISION, ENCODER, DECODER} from './grammar-model.js'

const wasm = new URL('../kokoro/', self.location.href).href  // the runtime is shared with the natural voices
for (const w of [ort.env.wasm, env.backends.onnx.wasm]) { w.wasmPaths = wasm; w.numThreads = 1; w.proxy = false }
const END = 1, MOST = 200

let loaded = 0, shown = -1
async function file([url, size]) {
  const kept = await fileCache.match(url)
  if (kept) return new Uint8Array(await kept.arrayBuffer())
  const response = await fetch(url)
  if (!response.ok) throw new Error('Download failed: ' + response.status)
  const data = new Uint8Array(size), reader = response.body.getReader()
  let at = 0
  for (let part; !(part = await reader.read()).done;) {
    if (at + part.value.length > size) throw new Error('Unexpected file size')
    data.set(part.value, at)
    at += part.value.length
    loaded += part.value.length
    const percent = Math.floor(100 * loaded / (ENCODER[1] + DECODER[1]))
    if (percent > shown) self.postMessage({type: 'progress', percent: shown = percent})
  }
  if (at !== size) throw new Error('The download was cut off')
  await fileCache.put(url, new Response(data))
  return data
}
let model
function load() {
  return model ??= (async () => {
    loaded = 0
    shown = -1
    const tokenizer = await AutoTokenizer.from_pretrained(GRAMMAR, {revision: REVISION})
    // One after the other, so the page never holds both files twice.
    const encoder = await ort.InferenceSession.create(await file(ENCODER))
    const decoder = await ort.InferenceSession.create(await file(DECODER))
    return {tokenizer, encoder, decoder}
  })().then(m => { self.postMessage({type: 'ready'}); return m }, err => { model = null; throw err })
}
const ids = list => new ort.Tensor('int64', BigInt64Array.from(list, BigInt), [1, list.length])
async function correct(text) {
  const {tokenizer, encoder, decoder} = await load()
  const input = tokenizer.encode('gec: ' + text), mask = ids(input.map(() => 1))
  const {last_hidden_state} = await encoder.run({input_ids: ids(input), attention_mask: mask})
  const out = [0], most = Math.min(MOST, input.length * 2)
  while (out.length < most) {
    const {logits} = await decoder.run({input_ids: ids(out), encoder_attention_mask: mask, encoder_hidden_states: last_hidden_state})
    const scores = logits.data.subarray(logits.data.length - logits.dims[2])
    let best = 0
    for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i
    if (best === END) return tokenizer.decode(out.slice(1), {skip_special_tokens: true})
    out.push(best)
  }
  return text  // it went in circles
}
self.onmessage = async ({data}) => {
  if (answered(data)) return
  try {
    if (data.type === 'load') await load()
    else if (data.type === 'correct') self.postMessage({type: 'corrected', id: data.id, text: await correct(data.text)})
  } catch (err) { self.postMessage({type: 'failed', id: data.id, message: String(err?.message || err)}) }
}
