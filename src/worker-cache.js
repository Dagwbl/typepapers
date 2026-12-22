// Where the speech workers keep their downloaded models.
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
// Takes the page's answers out of the worker's messages.
export function answered(data) {
  if (data.type !== 'cache-reply') return false
  replies.get(data.id)?.(data.data)
  replies.delete(data.id)
  return true
}
export {env}
