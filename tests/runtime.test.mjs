import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
test('the downloaded ONNX runtime belongs to the installed onnxruntime-web',()=>{
  const hash=createHash('sha256').update(read('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm')).digest('base64')
  assert.equal(read('src/worker-cache.js').toString().match(/RUNTIME_HASH = 'sha256-(.+)'/)[1],hash)
})
