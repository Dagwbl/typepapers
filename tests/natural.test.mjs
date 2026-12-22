import test from 'node:test'
import assert from 'node:assert/strict'
import {splitClauses,splitLong} from '../src/natural.js'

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
