import assert from 'node:assert/strict'
import test from 'node:test'
import { clampBarWidth, formatConfidencePct } from '../src/utils/formatConfidence.js'

test('formatConfidencePct caps >= 99.9% and prevents 100% round-ups', () => {
  assert.equal(formatConfidencePct(1), '99.9%')
  assert.equal(formatConfidencePct(0.9999), '99.9%')
  assert.equal(formatConfidencePct(0.999), '99.9%')
  assert.equal(formatConfidencePct(1.25), '99.9%')
  // Values that used to round to 100% under Math.round(score * 100)
  assert.equal(formatConfidencePct(0.995), '99.5%')
  assert.equal(formatConfidencePct(0.996), '99.6%')
  assert.notEqual(formatConfidencePct(0.9994), '100%')
  assert.notEqual(formatConfidencePct(1), '100.0%')
})

test('formatConfidencePct formats standard probabilities and floors <= 0.1%', () => {
  assert.equal(formatConfidencePct(0.875), '87.5%')
  assert.equal(formatConfidencePct(0.9524), '95.2%')
  assert.equal(formatConfidencePct(0.5), '50.0%')
  assert.equal(formatConfidencePct(0), '0.1%')
  assert.equal(formatConfidencePct(0.0004), '0.1%')
  assert.equal(formatConfidencePct(-0.2), '0.1%')
})

test('formatConfidencePct handles null, undefined, NaN, and invalid values safely', () => {
  for (const invalid of [null, undefined, Number.NaN, Infinity, -Infinity, '', 'not-a-number', true, false]) {
    assert.equal(formatConfidencePct(invalid), '—')
  }
})

test('clampBarWidth stays bounded in [0.5, 99.5] and returns 0 on invalid inputs', () => {
  assert.equal(clampBarWidth(null), 0)
  assert.equal(clampBarWidth(undefined), 0)
  assert.equal(clampBarWidth(Number.NaN), 0)
  assert.equal(clampBarWidth(''), 0)
  assert.equal(clampBarWidth(true), 0)
  assert.equal(clampBarWidth(0), 0.5)
  assert.equal(clampBarWidth(1), 99.5)
  assert.equal(clampBarWidth(0.75), 75)
})
