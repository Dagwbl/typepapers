// Adapted from TypeWords, GPL-3.0, 2026-12-20. See addon/NOTICE.txt.
import { reactive } from 'vue'

import { resolveWordLookup, stripWordPunctuation } from './dictionary.mjs'

export const wordLookupState = reactive({
  visible: false,
  loading: false,
  notFound: false,
  late: false,
  queryWord: '',
  data: null as any,
  x: 0,
  y: 0,
})

function updatePosition(target: HTMLElement) {
  const rect = target.getBoundingClientRect()
  wordLookupState.x = rect.left + rect.width / 2
  wordLookupState.y = rect.bottom + 8
}

let generation = 0
async function fetchWordData(rawWord: string) {
  const id = ++generation
  const result = await resolveWordLookup(rawWord)
  if (id !== generation) return
  if (!result.query) {
    wordLookupState.notFound = true
    wordLookupState.loading = false
    wordLookupState.data = null
    return
  }

  wordLookupState.queryWord = result.query
  wordLookupState.data = result.data
  wordLookupState.notFound = !result.data
  wordLookupState.late = !!result.late
  wordLookupState.loading = false
}

export function closeWordLookup() {
  generation++
  wordLookupState.visible = false
}

export async function lookupWord(e: MouseEvent, rawWord: string, playAudio?: (word: string) => void) {
  e.stopPropagation()
  const target = e.currentTarget as HTMLElement | null
  if (!target) return

  updatePosition(target)
  wordLookupState.visible = true
  wordLookupState.loading = true
  wordLookupState.notFound = false
  wordLookupState.data = null

  const stripped = stripWordPunctuation(rawWord)
  wordLookupState.queryWord = stripped
  if (stripped) {
    playAudio?.(stripped)
  }

  await fetchWordData(stripped)
  if (wordLookupState.visible && target.isConnected) {
    updatePosition(target)
  }
}

export function useWordLookup() {
  return {
    state: wordLookupState,
    lookupWord,
    close: closeWordLookup,
  }
}


