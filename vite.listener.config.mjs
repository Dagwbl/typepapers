// Builds the optional speech recognizer (worker.js) and grammar check (grammar.js) into addon/content/listener/. They use the ONNX runtime in addon/content/kokoro/.
import {fileURLToPath} from 'node:url'
import kokoro from './vite.kokoro.config.mjs'
const here = p => fileURLToPath(new URL(p, import.meta.url))
export default {
  define: kokoro.define,
  resolve: kokoro.resolve,
  base: './',
  build: {outDir: here('addon/content/listener'), emptyOutDir: true, copyPublicDir: false,
    lib: {entry: {worker: here('src/listen-worker.js'), grammar: here('src/grammar-worker.js')}, formats: ['es'], fileName: (_, name) => name + '.js'},
    rollupOptions: {output: {chunkFileNames: 'shared.js'}}},
}
