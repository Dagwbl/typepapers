// Builds the optional speech and grammar workers into addon/content/speech/. They share one copy of Transformers.js.
import {fileURLToPath} from 'node:url'
import {copyFileSync} from 'node:fs'
import {transformWithEsbuild} from 'vite'
const here = p => fileURLToPath(new URL(p, import.meta.url))
export default {
  define: {'process.env.NODE_ENV': '"production"'},
  resolve: {alias: [
    {find: /^(fs\/promises|fs|path|url)$/, replacement: here('src/shims/empty.js')},
    // WebAssembly only. The runtime itself is downloaded with the first model, see src/worker-cache.js.
    {find: /^onnxruntime-web$/, replacement: here('node_modules/onnxruntime-web/dist/ort.wasm.min.mjs')},
  ]},
  base: './',
  build: {outDir: here('addon/content/speech'), emptyOutDir: true, copyPublicDir: false,
    lib: {entry: {voice: here('src/kokoro-worker.js'), listener: here('src/listen-worker.js'), 'tiny-listener': here('src/tiny-listen-worker.js'), grammar: here('src/grammar-worker.js')},
      formats: ['es'], fileName: (_, name) => name + '.js'},
    rollupOptions: {output: {chunkFileNames: 'shared.js'}}},
  // Vite keeps the spaces in ES libraries, so take them out at the very end.
  plugins: [{name: 'small-workers', async generateBundle(_, bundle) {
    for (const chunk of Object.values(bundle)) chunk.code = (await transformWithEsbuild(chunk.code, chunk.fileName, {minify: true, sourcemap: false})).code
  }, closeBundle() {
    copyFileSync(here('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs'), here('addon/content/speech/ort-wasm-simd-threaded.mjs'))
  }}],
}
