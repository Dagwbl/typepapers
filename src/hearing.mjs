// Turns microphone sound into stretches of speech, and helps the recognizer with words it can expect.
export const RATE = 16000, FRAME = 512  // the sound both speech models work on; one frame is 32 ms

// Changes the sampling rate of a stream. The low-pass filter keeps hiss from folding into speech.
export function resampler(rate) {
  const step = rate / RATE, half = Math.ceil(12 * Math.max(1, step)), cut = Math.min(1, 1 / step) * .92
  const kernels = new Map()
  const kernel = shift => {
    const key = Math.round(shift * 1000)
    if (!kernels.has(key)) {
      const taps = Float32Array.from({length: 2 * half}, (_, i) => {
        const x = i - half + 1 - key / 1000, a = Math.PI * x
        return (x ? Math.sin(a * cut) / a : cut) * (.5 + .5 * Math.cos(a / half)) * (Math.abs(x) <= half)
      })
      const sum = taps.reduce((a, b) => a + b, 0)
      kernels.set(key, taps.map(t => t / sum))
    }
    return kernels.get(key)
  }
  let held = new Float32Array(half - 1), at = half - 1
  return chunk => {
    const all = new Float32Array(held.length + chunk.length), out = []
    all.set(held)
    all.set(chunk, held.length)
    for (; Math.floor(at) + half < all.length; at += step) {
      const whole = Math.floor(at), taps = kernel(at - whole), from = whole - half + 1
      let sum = 0
      for (let i = 0; i < taps.length; i++) sum += taps[i] * all[from + i]
      out.push(sum)
    }
    const drop = Math.max(0, Math.min(all.length, Math.floor(at) - half + 1))
    held = all.slice(drop)
    at -= drop
    return Float32Array.from(out)
  }
}

const LEAD = 10     // frames kept from before the voice starts, so its first sound is not cut off
const PAUSE = 16    // a pause this long ends a stretch
const LONG = 190    // after 6 seconds a short breath is enough, because long stretches take long to recognize
const BREATH = 7
const MOST = 440    // 14 seconds; longer than this it is cut at the quietest moment

// Collects frames into stretches of speech. p is how likely a frame holds a voice, from 0 to 1.
export function segmenter() {
  let frames = [], chances = [], open = false, quiet = 0, voiced = 0, last = 0
  const join = list => {
    const out = new Float32Array(list.length * FRAME)
    list.forEach((f, i) => out.set(f, i * FRAME))
    return out
  }
  function reset(keep = 0) {
    frames = keep ? frames.slice(-keep) : []
    chances = keep ? chances.slice(-keep) : []
    open = false
    quiet = voiced = last = 0
  }
  return {
    // Returns the sound of a stretch when it has ended.
    add(frame, p) {
      frames.push(frame)
      chances.push(p)
      if (!open) {
        if (frames.length > LEAD + 2) { frames.shift(); chances.shift() }
        if (p < .5 || !(chances.at(-2) >= .5)) return null
        open = true
        voiced = 2
        last = frames.length
        return null
      }
      if (p >= .35) { quiet = 0; voiced++; last = frames.length } else quiet++
      if (quiet >= (frames.length > LONG ? BREATH : PAUSE)) {
        const sound = voiced > 3 ? join(frames) : null  // a click or a cough is shorter
        reset(LEAD)
        return sound
      }
      if (frames.length < MOST) return null
      let cut = MOST - 90
      for (let i = cut; i < MOST - 10; i++) if (chances[i] < chances[cut]) cut = i
      const sound = join(frames.slice(0, cut))
      frames = frames.slice(cut)
      chances = chances.slice(cut)
      quiet = 0
      voiced = last = frames.length
      return sound
    },
    get open() { return open && voiced > 3 },
    get quiet() { return quiet },
    get last() { return last },   // the last frame with a voice in this stretch
    sound: () => join(frames),
    reset,
  }
}

// Counts the long silences between two moments of speech. A talk is quiet before its first word
// and after its last one, and those are not pauses.
export function pauseCounter(shortest = 2) {
  let quiet = 0, before = 0, started = false
  const pauses = []
  return {
    pauses,
    // Returns true when a long pause has just ended.
    add(p) {
      const voiced = p >= .5, sure = voiced && before >= .5  // one frame alone is a click
      before = p
      if (!voiced) { quiet++; return false }
      if (!sure) return false
      const seconds = quiet * FRAME / RATE, long = started && seconds >= shortest
      if (long) pauses.push(Math.round(seconds * 10) / 10)
      started = true
      quiet = 0
      return long
    },
  }
}

// The word pieces that would continue the expected text after what was heard so far.
// starts(id) tells whether a piece begins a new word. openings are the first pieces of the sentences. The recognizer prefers these a little, which is
// enough for "metakaolin" over "metacalin", but not for a word that was not said.
export function continuations(heard, expected, starts, openings = []) {
  if (!heard.length) return new Set(openings)
  const next = new Set(), said = new Set(heard.slice(1).map((id, i) => heard[i] + ' ' + id))
  for (let k = 0; k < expected.length - 1; k++) {
    if (heard.at(-1) !== expected[k] || said.has(expected[k] + ' ' + expected[k + 1])) continue
    // Inside a word, all of the word so far has to match.
    let a = k, b = heard.length - 1
    if (!starts(expected[k + 1])) while (!starts(expected[a]) && a && b && heard[b - 1] === expected[a - 1]) { a--; b-- }
    if (starts(expected[k + 1]) || starts(expected[a])) next.add(expected[k + 1])
  }
  return next
}

// On half a word or on noise the recognizer can repeat itself without end: "the energy used in the energy
// used in". Returns how many pieces at the end are such repeats, or 0.
export function looping(heard) {
  for (let n = 1; n <= 12; n++) {
    const times = n < 4 ? 3 : 2
    if (heard.length < n * times) break
    let i = heard.length - 1
    const from = heard.length - n * (times - 1)
    while (i >= from && heard[i] === heard[i - n]) i--
    if (i < from) return n * (times - 1)
  }
  return 0
}

// In silence it likes to number sentences that have no numbers: "1. Ventilation and refrigeration. 2."
export function withoutNumbering(text) {
  return text.replace(/(^|[.?!,])(?:\s*\d{1,2}\.)+(?=\s|$)/g, '$1').trim()
}
