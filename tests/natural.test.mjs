import test from 'node:test'
import assert from 'node:assert/strict'
import {playClip,splitClauses,splitLong} from '../src/natural.js'

test('fresh Repeat output preserves the clip when the device mutes startup audio', t => {
  const rate = 24000
  const firstAudibleFrame = rate * .35
  const heard = []
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
    else delete globalThis.AudioContext
  })
  globalThis.AudioContext = class {
    destination = {}
    createBuffer(_channels, length) {
      const samples = new Float32Array(length)
      return {samples, copyToChannel(audio, _channel, offset) { samples.set(audio, offset) }}
    }
    createBufferSource() {
      return {connect: gain => gain, start() { heard.push(...this.buffer.samples.slice(firstAudibleFrame)) }, stop(){}}
    }
    createGain() { return {gain:{}, connect(){}} }
    close() { return Promise.resolve() }
  }
  const audio = Float32Array.of(.25, .5, .75)
  const stop = playClip({audio, rate}, 1, undefined, true)
  stop()
  assert.deepEqual(heard.filter(Boolean), Array.from(audio))
})

test('splitClauses keeps short sentences whole', () => {
  assert.deepEqual(splitClauses('Expanded perlite lowers density.'), ['Expanded perlite lowers density.'])
})

test('splitClauses breaks long sentences at clause punctuation', () => {
  const s = 'Replacing sand with expanded perlite lowered the thermal conductivity of the mortar, although compressive strength decreased at higher replacement levels; this trade-off matters underground.'
  const parts = splitClauses(s)
  assert.ok(parts.length >= 2)
  assert.equal(parts.join(' '), s)
})

test('splitClauses keeps commas inside numbers and joins tiny tails', () => {
  const s = 'The samples cured for 1,000 hours in a sealed chamber at constant temperature, then dried.'
  assert.deepEqual(splitClauses(s), [s])
})

test('splitLong keeps normal sentences whole and splits very long ones without losing words', () => {
  const s = 'Replacing sand with perlite lowered the conductivity of the mortar, although strength decreased; this matters underground.'
  assert.deepEqual(splitLong(s), [s])
  for (const long of [Array(6).fill(s).join(' '), Array(120).fill('mortar').join(' ')]) {
    const parts = splitLong(long)
    assert.ok(parts.length > 1 && parts.every(p => p.length <= 320))
    assert.equal(parts.join(' '), long)
  }
})
