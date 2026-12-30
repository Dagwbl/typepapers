// Where the speech workers keep their downloaded models, and the runtime that runs them.
import {env} from '@huggingface/transformers'

import {fileCache} from './worker-files.js'
export {fileCache, answered} from './worker-files.js'

// Zotero crashes when a privileged page touches the Cache API (DOMCacheThread).
// Model files are stored by the page through Zotero's file API instead.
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
export {env}
