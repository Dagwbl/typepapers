// Speech models and their runtime live in the Zotero profile, read and written through IOUtils.
// Without IOUtils (a plain browser) nothing is stored and files download again.
const store = globalThis.IOUtils && globalThis.PathUtils?.profileDir
  ? PathUtils.join(PathUtils.profileDir, 'typepapers-kokoro') : null
async function fileFor(key) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))
  return PathUtils.join(store, Array.from(hash, b => b.toString(16).padStart(2, '0')).join(''))
}
// Answers a worker's request for a stored file. missing() is called when a model has to be downloaded.
export async function answerCache(worker, {op, id, key, data}, missing) {
  let reply = null
  try {
    if (store && op === 'get') {
      const path = await fileFor(key)
      if (await IOUtils.exists(path)) reply = (await IOUtils.read(path)).buffer
    } else if (store && op === 'put') {
      const path = await fileFor(key)
      await IOUtils.makeDirectory(store, {ignoreExisting: true})
      await IOUtils.write(path, new Uint8Array(data), {tmpPath: path + '.part'})
    }
  } catch (err) {
    console.warn('Type Papers model files', err)
    reply = null
  }
  if (op === 'get' && !reply && /\.(onnx|wasm)$/.test(key)) missing?.()
  worker.postMessage({type: 'cache-reply', id, data: reply}, reply ? [reply] : [])
}
export async function stored(keys) {
  if (!store) return false
  try {
    for (const key of keys) if (!await IOUtils.exists(await fileFor(key))) return false
    return true
  } catch { return false }
}
