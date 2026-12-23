// Where the speech workers keep their downloaded models, and the runtime that runs them.
import {env} from '@huggingface/transformers'

// Zotero crashes when a privileged page touches the Cache API (DOMCacheThread),
// so neither Transformers.js nor kokoro-js may use it. Files are stored by the
// page through Zotero's file API instead. See src/model-files.js.
const replies = new Map()
let asked = 0
function ask(op, key, data) {
  return new Promise(resolve => {
    const id = ++asked
    replies.set(id, resolve)
    self.postMessage({type: 'cache', op, id, key: String(key), data}, data ? [data] : [])
  })
}
export const fileCache = {
  async match(key) {
    const data = await ask('get', key)
    return data ? new Response(data) : undefined
  },
  async put(key, response) {
    await ask('put', key, await response.arrayBuffer())
  },
}
env.useBrowserCache = false
env.useFSCache = false
env.useCustomCache = true
env.customCache = fileCache
env.allowLocalModels = false

// The ONNX runtime (11 MB) is downloaded with the first model. It is the file of the onnxruntime-web version in
// package-lock.json, and its hash is checked at every start, so nothing else can ever run. tests/runtime.test.mjs compares them.
export const RUNTIME = 'https://raw.githubusercontent.com/Dagwbl/typepapers/0b6e1deb66adbdb57f57993192e3d897698233c0/addon/content/kokoro/ort-wasm-simd-threaded.wasm'
export const RUNTIME_HASH = '8GFHLG531tUNB5qs3A/5tj/uKH3dLL9Gz2JDjTiR3is='
const wasm = env.backends.onnx.wasm
wasm.wasmPaths = new URL('./', self.location.href).href  // its JavaScript part ships with the plugin
wasm.numThreads = 1
wasm.proxy = false
let runtime
async function genuine(data) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return btoa(String.fromCharCode(...hash)) === RUNTIME_HASH
}
export function loadRuntime() {
  return runtime ??= (async () => {
    let data = await (await fileCache.match(RUNTIME))?.arrayBuffer()
    if (!data || !await genuine(data)) {
      const response = await fetch(RUNTIME)
      if (!response.ok) throw new Error('Download failed: ' + response.status)
      data = await response.arrayBuffer()
      if (!await genuine(data)) throw new Error('The download was damaged')
      await fileCache.put(RUNTIME, new Response(data))
    }
    wasm.wasmBinary = data
  })().catch(err => { runtime = null; throw err })
}
// Takes the page's answers out of the worker's messages.
export function answered(data) {
  if (data.type !== 'cache-reply') return false
  replies.get(data.id)?.(data.data)
  replies.delete(data.id)
  return true
}
export {env}
