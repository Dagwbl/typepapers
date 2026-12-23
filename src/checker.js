import {reactive, computed} from 'vue'
import {answerCache, stored} from './model-files.js'
import {ENCODER, DECODER} from './grammar-model.js'
import {corrections} from './grammar.mjs'

// The optional grammar check for sentences the reader wrote.
// state: '' (not known yet), offer (needs its one-time download), downloading, on or failed.
export const checker = reactive({state: '', percent: 0, busy: false})
export const checkedHint = computed(() => checker.state === 'on' ? 'Grammar is checked when you save. The meaning is up to you.' : 'Grammar and meaning are up to you.')
const PATIENCE = 15000, REST = 120000, STALL = 45000

let worker, asked = 0, waiting = new Map(), users = 0, rest, stall
// A download that stands still ends, so it can be tried again.
function watchDownload() {
  clearTimeout(stall)
  if (checker.state === 'downloading') stall = setTimeout(() => stop('The download stopped'), STALL)
}
function connect() {
  if (worker) return
  worker = new Worker(new URL('listener/grammar.js', document.baseURI), {type: 'module'})
  worker.onmessage = ({data}) => {
    watchDownload()
    if (data.type === 'cache') answerCache(worker, data)
    else if (data.type === 'progress') checker.percent = data.percent
    else if (data.type === 'ready') { checker.state = 'on'; clearTimeout(stall) }
    else if (data.type === 'corrected') { waiting.get(data.id)?.(data.text); waiting.delete(data.id) }
    else if (data.type === 'failed') stop(data.message)
  }
  worker.onerror = event => { event.preventDefault?.(); stop(event.message) }
  addEventListener('pagehide', () => worker?.terminate(), {once: true})
}
function stop(message) {
  if (message) { console.warn('Type Papers grammar check', message); checker.state = 'failed' }
  clearTimeout(stall)
  worker?.terminate()
  worker = null
  for (const done of waiting.values()) done(null)
  waiting.clear()
}
export function downloadChecker() {
  checker.state = 'downloading'
  checker.percent = 0
  watchDownload()
  connect()
  worker.postMessage({type: 'load'})
}
// A page that uses the check calls join when it opens and leave when it closes. The model stays in memory a little longer.
export async function join() {
  users++
  clearTimeout(rest)
  if (checker.state === 'downloading') return
  if (await stored([ENCODER[0], DECODER[0]])) { checker.state = 'on'; connect(); worker.postMessage({type: 'load'}) }
  else if (checker.state !== 'on') checker.state = 'offer'
}
export function leave() {
  users--
  clearTimeout(rest)
  rest = setTimeout(() => { if (!users && checker.state !== 'downloading') stop() }, REST)
}
// The changes to suggest, or null. A check that fails or takes too long never holds a sentence back.
export async function check(text) {
  if (checker.state !== 'on') return null
  checker.busy = true
  try {
    connect()
    const id = ++asked
    const fixed = await new Promise(resolve => {
      waiting.set(id, resolve)
      setTimeout(() => { waiting.delete(id); resolve(null) }, PATIENCE)
      worker.postMessage({type: 'correct', id, text})
    })
    return fixed ? corrections(text, fixed) : null
  } finally { checker.busy = false }
}
