import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatDms, formatPosition, parseDms } from '../src/index.js'

test('formatting with hemisphere', () => {
  assert.equal(formatDms(33.3, 'lat'), '33°18\'00.00"N')
  assert.equal(formatDms(-5.4, 'lon'), '5°24\'00.00"W')
  assert.equal(formatDms(-26.1, 'lat'), '26°06\'00.00"S')
  assert.equal(formatDms(5.4, 'lon'), '5°24\'00.00"E')
  assert.equal(formatDms(0, 'lat'), '0°00\'00.00"N')
})

test('signed formatting and decimals', () => {
  assert.equal(formatDms(-5.4, 'lon', { hemisphere: false }), '-5°24\'00.00"')
  assert.equal(formatDms(33.123456, 'lat', { decimals: 0 }), '33°07\'24"N')
  assert.equal(formatDms(33.123456, 'lat', { decimals: 4 }), '33°07\'24.4416"N')
})

test('seconds rounding propagates to minutes and degrees', () => {
  assert.equal(formatDms(33.99999999, 'lat'), '34°00\'00.00"N')
  assert.equal(formatDms(33.99999999, 'lat', { decimals: 0 }), '34°00\'00"N')
  assert.equal(formatDms(-5.999999999, 'lon'), '6°00\'00.00"W')
})

test('a negative zero after rounding carries no sign', () => {
  assert.equal(formatDms(-1e-9, 'lon', { hemisphere: false }), '0°00\'00.00"')
})

test('formatPosition: latitude then longitude', () => {
  assert.equal(formatPosition({ lon: -5.4, lat: 33.3 }), '33°18\'00.00"N 5°24\'00.00"W')
})

test('parsing: common forms', () => {
  assert.equal(parseDms('33°18\'00"N'), 33.3)
  assert.equal(parseDms('33°18\'00.00"N', 'lat'), 33.3)
  assert.ok(Math.abs(parseDms('5°24\'00"W') + 5.4) < 1e-12)
  assert.ok(Math.abs(parseDms('5 24 0 O', 'lon') + 5.4) < 1e-12)
  assert.ok(Math.abs(parseDms('W 5 24 0') + 5.4) < 1e-12)
  assert.ok(Math.abs(parseDms('-5°24\'') + 5.4) < 1e-12)
  assert.equal(parseDms('N 33 18 0'), 33.3)
  assert.equal(parseDms('33,3 N'), 33.3)
  assert.equal(parseDms('26°06\'S'), -26.1)
  assert.equal(parseDms("33°18''N"), 33.3)
})

test('parsing: round trip with formatting', () => {
  for (const v of [-17.1, -5.8128, 20.77, 35.7673, 0, 27.1253]) {
    const axis = Math.abs(v) <= 90 ? 'lat' : 'lon'
    assert.ok(Math.abs(parseDms(formatDms(v, axis, { decimals: 4 })) - v) < 1e-7, String(v))
  }
})

test('parsing: clear rejections', () => {
  for (const t of ['', '   ', 'abc', '33°75\'00"N', '33°18\'61"N', '-33°N', '33°18\'00"X', '33 N S', '33.5°18\'N', '1 2 3 4']) {
    assert.throws(() => parseDms(t), { code: 'INVALID_DMS' }, `"${t}"`)
  }
  assert.throws(() => parseDms('91°N', 'lat'), { code: 'INVALID_DMS' })
  assert.throws(() => parseDms('33°W', 'lat'), { code: 'INVALID_DMS' })
  assert.throws(() => parseDms('5°N', 'lon'), { code: 'INVALID_DMS' })
  assert.throws(() => parseDms(33.3), { code: 'INVALID_DMS' })
})

test('formatting: rejections', () => {
  assert.throws(() => formatDms(91, 'lat'), { code: 'INVALID_INPUT' })
  assert.throws(() => formatDms(NaN, 'lat'), { code: 'INVALID_INPUT' })
  assert.throws(() => formatDms(1, 'x'), { code: 'INVALID_INPUT' })
})
