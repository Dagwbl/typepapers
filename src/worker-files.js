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
export function answered(data) {
  if (data.type !== 'cache-reply') return false
  replies.get(data.id)?.(data.data)
  replies.delete(data.id)
  return true
}
