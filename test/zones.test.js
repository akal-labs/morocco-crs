import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lambertZone, findZone, fromWgs84, toWgs84, toUtm, fromUtm, GeodesyError, ZONES } from '../src/index.js'
import { fixture } from './helpers.js'

test('zone choice: control points', () => {
  for (const p of fixture.points) assert.equal(lambertZone(p.lon, p.lat).zone, p.zone, p.name)
})

test('exact cutoffs: 31.5, 27.9 and 24.3 °N belong to the northern zone', () => {
  assert.equal(lambertZone(-7, 31.5).zone, 1)
  assert.equal(lambertZone(-7, 31.4999999).zone, 2)
  assert.equal(lambertZone(-12, 27.9).zone, 2)
  assert.equal(lambertZone(-12, 27.8999999).zone, 3)
  assert.equal(lambertZone(-14, 24.3).zone, 3)
  assert.equal(lambertZone(-14, 24.2999999).zone, 4)
})

test('the four zones carry the expected EPSG codes and exclude EPSG:26193 (deprecated)', () => {
  assert.deepEqual(ZONES.map(z => z.code), ['EPSG:26191', 'EPSG:26192', 'EPSG:26194', 'EPSG:26195'])
  assert.throws(() => findZone(26193), { code: 'UNKNOWN_ZONE' })
})

test('findZone accepts number, Roman numerals, code and EPSG code', () => {
  for (const id of [1, 'I', 'i', 26191, '26191', 'EPSG:26191']) assert.equal(findZone(id).code, 'EPSG:26191', String(id))
  for (const id of [4, 'IV', 26195, 'epsg:26195']) assert.equal(findZone(id).code, 'EPSG:26195', String(id))
})

test('outside Morocco: clear error and stable code', () => {
  for (const [lon, lat] of [[2.3522, 48.8566], [-3.7038, 40.4168], [-74, 40.7], [0, 0], [-6.85, 38.5]]) {
    assert.throws(() => lambertZone(lon, lat), e => e instanceof GeodesyError && e.code === 'OUTSIDE_MOROCCO' && /outside Morocco/.test(e.message))
    assert.throws(() => fromWgs84(lon, lat), { code: 'OUTSIDE_MOROCCO' })
    assert.throws(() => toUtm(lon, lat), { code: 'OUTSIDE_MOROCCO' })
  }
})

test('absurd Lambert: error rather than a wrong position', () => {
  assert.throws(() => toWgs84(50_000_000, 0, 1), { code: 'OUTSIDE_MOROCCO' })
  assert.throws(() => toWgs84(-3_000_000, 5_000_000, 2), { code: 'OUTSIDE_MOROCCO' })
})

test('invalid inputs', () => {
  for (const bad of [NaN, Infinity, '1', null, undefined]) {
    assert.throws(() => toWgs84(bad, 300000, 1), { code: 'INVALID_INPUT' })
    assert.throws(() => fromWgs84(-5, bad), { code: 'INVALID_INPUT' })
  }
  assert.throws(() => toWgs84(500000, 300000, 5), { code: 'UNKNOWN_ZONE' })
})

test('UTM: zones 28 to 30 only', () => {
  assert.equal(toUtm(-16, 28).zone, 28)
  assert.equal(toUtm(-9, 31).zone, 29)
  assert.equal(toUtm(-3, 34).zone, 30)
  assert.throws(() => fromUtm(500000, 3000000, 31), { code: 'UNKNOWN_ZONE' })
  assert.throws(() => toUtm(-9, 31, 33), { code: 'UNKNOWN_ZONE' })
})
