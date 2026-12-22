// Builds the optional speech recognizer into addon/content/listener/. It uses the ONNX runtime in addon/content/kokoro/.
import {fileURLToPath} from 'node:url'
import kokoro from './vite.kokoro.config.mjs'
const here = p => fileURLToPath(new URL(p, import.meta.url))
export default {
  define: kokoro.define,
  resolve: kokoro.resolve,
  build: {outDir: here('addon/content/listener'), emptyOutDir: true, copyPublicDir: false,
    lib: {entry: here('src/listen-worker.js'), formats: ['es'], fileName: () => 'worker.js'}},
}
