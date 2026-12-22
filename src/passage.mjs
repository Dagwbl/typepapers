// Plays a passage as one continuous stream. Sentences are placed on the audio
// clock ahead of time, so the pauses between them are chosen here instead of
// depending on how quickly the next sentence becomes ready.
export const PAUSES = {clause: .1, sentence: .35, paragraph: .7, section: 1}
// Speech kept ready after the sentence being heard. It is measured in listening time,
// because a short sentence gives little time to make the next one.
export const AHEAD = {seconds: 30, sentences: 2, most: 10}

// Decides when a system voice should read instead of a natural voice that is not there yet:
// at once during its download, or after a long silence on a computer that is too slow for it.
// Loading the voice from disk does not count. Call it regularly with the seconds since the last call.
export const PATIENCE = 8
export function patience(limit = PATIENCE) {
  let silence = 0
  return (seconds, {waiting, downloading, ready}) => {
    if (!waiting) { silence = 0; return '' }
    if (downloading) return 'download'
    if (ready) silence += seconds
    return silence >= limit ? 'slow' : ''
  }
}

// The sentences after a given one that should be ready. text(i) is null past the end.
export function upcoming(text, from, speed = 1) {
  const out = []
  let seconds = 0
  for (let i = from; out.length < AHEAD.most && (out.length < AHEAD.sentences || seconds < AHEAD.seconds); i++) {
    const words = text(i)
    if (words == null) break
    out.push(words)
    seconds += words.length / 15 / speed  // About 15 characters are spoken in a second.
  }
  return out
}

// Seconds of silence before sentence i, from where it sits in the paper.
export function pauseBefore(rows, i) {
  const a = rows[i - 1], b = rows[i]
  if (!a || !b) return PAUSES.sentence
  if (a.section !== b.section || a.sec !== b.sec) return PAUSES.section
  return a.para !== b.para ? PAUSES.paragraph : PAUSES.sentence
}

// Neural voices add about 0.3 s of silence before and 0.5 s after every clip.
export function trimSilence(audio, rate, level = .01) {
  let from = 0, to = audio.length
  while (from < to && Math.abs(audio[from]) < level) from++
  while (to > from && Math.abs(audio[to - 1]) < level) to--
  if (from === to) return audio
  from = Math.max(0, from - Math.round(rate * .02))
  to = Math.min(audio.length, to + Math.round(rate * .05))
  const out = audio.slice(from, to)
  const fade = Math.min(Math.round(rate * .01), out.length >> 1)
  for (let k = 0; k < fade; k++) {
    out[k] *= k / fade
    out[out.length - 1 - k] *= k / fade
  }
  return out
}

// output: now(), play(clip, at) returning a cancel function, seconds(clip).
// parts(i, first): promises for the clips of sentence i, or null after the end.
// prepare(from): asks for the sentences after the one being placed.
export function createPassage({output, parts, prepare, pause, speed, onsentence, onwait, onend, onfail}) {
  let token = 0, marks = [], endAt = 0, current = 0, finished = false, waiting, wake

  function setWaiting(value) {
    if (waiting !== value) onwait(waiting = value)
  }
  async function fill(i) {
    const mine = ++token
    finished = false
    for (let first = !marks.length; ; i++, first = false) {
      while (i > current + AHEAD.sentences && (endAt - output.now() >= AHEAD.seconds || i > current + AHEAD.most)) {
        await new Promise(resolve => { wake = resolve })
        if (mine !== token) return
      }
      const clips = parts(i, first)
      if (!clips) { finished = true; return }
      prepare(i + 1)
      const mark = {i, at: 0, end: 0, cancels: [], complete: false}
      for (let k = 0; k < clips.length; k++) {
        let clip
        try { clip = await clips[k] } catch (err) {
          if (mine === token) onfail(err, i)
          return
        }
        if (mine !== token) return
        const gap = first && !k ? 0 : (k ? PAUSES.clause : pause(i)) / speed()
        const at = Math.max(output.now() + .05, endAt + gap)
        if (!k) { mark.at = at; marks.push(mark) }
        mark.cancels.push(output.play(clip, at))
        mark.end = endAt = at + output.seconds(clip)
      }
      mark.complete = true
    }
  }
  function cancel(list) { for (const mark of list) for (const stop of mark.cancels) stop() }

  return {
    start(i) {
      this.stop()
      current = i
      setWaiting(true)
      fill(i)
    },
    // Called several times a second: follows the audio clock.
    tick() {
      const now = output.now()
      while (marks.length && marks[0].at <= now) {
        if (marks.length > 1 && marks[1].at <= now) { marks.shift(); continue }
        if (!marks[0].heard) {
          marks[0].heard = true
          current = marks[0].i
          onsentence(current)
        }
        break
      }
      const silent = !marks.length || now >= endAt
      if (silent && finished) return onend()
      setWaiting(silent)
      wake?.()
      wake = null
    },
    // The voice or speed changed: finish the sentence being heard, redo the rest.
    retune() {
      const heard = marks.filter(m => m.heard)
      const last = heard.at(-1)
      if (!last?.complete) return this.start(current)
      cancel(marks.filter(m => !m.heard))
      marks = heard
      endAt = last.end
      fill(last.i + 1)
    },
    // Where another voice should go on: after the last sentence if it was heard to its end.
    next() {
      const last = marks.at(-1)
      return last?.heard && last.complete && output.now() >= last.end ? last.i + 1 : current
    },
    stop() {
      token++
      cancel(marks)
      marks = []
      endAt = 0
      finished = false
      waiting = undefined
      wake?.()
      wake = null
    },
  }
}
