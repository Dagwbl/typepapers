// Builds the optional Kokoro speech worker into addon/content/kokoro/.
import {fileURLToPath} from 'node:url'
import {copyFileSync, mkdirSync} from 'node:fs'
const here = p => fileURLToPath(new URL(p, import.meta.url))
const out = here('addon/content/kokoro')
export default {
  define: {'process.env.NODE_ENV': '"production"'},
  resolve: {alias: [
    {find: /^(fs\/promises|fs|path|url)$/, replacement: here('src/shims/empty.js')},
    // WebAssembly only. Skips the 21 MB WebGPU runtime.
    {find: /^onnxruntime-web$/, replacement: here('node_modules/onnxruntime-web/dist/ort.wasm.bundle.min.mjs')},
  ]},
  build: {outDir: out, emptyOutDir: true, copyPublicDir: false,
    lib: {entry: here('src/kokoro-worker.js'), formats: ['es'], fileName: () => 'worker.js'}},
  plugins: [{name: 'ort-wasm', closeBundle() {
    mkdirSync(out, {recursive: true})
    for (const f of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'])
      copyFileSync(here('node_modules/onnxruntime-web/dist/' + f), out + '/' + f)
  }}],
}
