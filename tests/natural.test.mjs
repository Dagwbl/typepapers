import test from 'node:test'
import assert from 'node:assert/strict'
import {splitClauses} from '../src/natural.js'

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
