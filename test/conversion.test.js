import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toWgs84, fromWgs84, merchichToWgs84, wgs84ToMerchich, toUtm, fromUtm } from '../src/index.js'
import { fixture, metres } from './helpers.js'

for (const p of fixture.points) {
  test(`${p.name}: WGS 84 to Lambert zone ${p.zone}, difference from cs2cs < 1 mm`, () => {
    const r = fromWgs84(p.lon, p.lat, p.zone)
    assert.ok(Math.hypot(r.x - p.x, r.y - p.y) < 0.001, `x,y = ${r.x}, ${r.y} versus ${p.x}, ${p.y}`)
    assert.equal(r.zone, p.zone)
  })

  test(`${p.name}: Lambert to WGS 84, difference from cs2cs < 0.1 mm`, () => {
    const r = toWgs84(p.x, p.y, p.zone)
    assert.ok(metres(r.lon, r.lat, p.lonBack, p.latBack) < 0.0001, `${r.lon}, ${r.lat} versus ${p.lonBack}, ${p.latBack}`)
  })

  test(`${p.name}: Lambert round trip, < 5 mm (the residual exists in PROJ too)`, () => {
    const a = fromWgs84(p.lon, p.lat)
    assert.equal(a.zone, p.zone, 'zone chosen automatically')
    const b = toWgs84(a.x, a.y, a.zone)
    assert.ok(metres(b.lon, b.lat, p.lon, p.lat) < 0.005)
  })

  test(`${p.name}: geographic Merchich, difference from cs2cs < 1 mm (forward) and < 0.1 mm (back)`, () => {
    const m = wgs84ToMerchich(p.lon, p.lat)
    assert.ok(metres(m.lon, m.lat, p.merchichLon, p.merchichLat) < 0.001)
    const w = merchichToWgs84(p.merchichLon, p.merchichLat)
    assert.ok(metres(w.lon, w.lat, p.merchichBackLon, p.merchichBackLat) < 0.0001)
    const forward = merchichToWgs84(m.lon, m.lat)
    assert.ok(metres(forward.lon, forward.lat, p.lon, p.lat) < 0.005)
  })

  test(`${p.name}: UTM zone ${p.utm.zone}, difference from cs2cs < 1 mm`, () => {
    const u = toUtm(p.lon, p.lat)
    assert.equal(u.zone, p.utm.zone)
    assert.ok(Math.hypot(u.easting - p.utm.easting, u.northing - p.utm.northing) < 0.001)
    const w = fromUtm(u.easting, u.northing, u.zone)
    assert.ok(metres(w.lon, w.lat, p.lon, p.lat) < 0.001)
  })
}

test('UTM: the three forced zones work at the extremes of the extent', () => {
  for (const [lon, lat] of [[-17.16, 20.71], [-1.01, 35.97]]) {
    for (const zone of [28, 29, 30]) {
      const u = toUtm(lon, lat, zone)
      assert.equal(u.code, `EPSG:${32600 + zone}`)
      const w = fromUtm(u.easting, u.northing, zone)
      assert.ok(metres(w.lon, w.lat, lon, lat) < 0.0001)
    }
  }
})

test('UTM inverse: rejects absurd values without periodic wrap-around', () => {
  assert.throws(() => fromUtm(500000, 44_000_000, 30), { code: 'OUTSIDE_MOROCCO' })
  assert.throws(() => fromUtm(1e100, 4_000_000, 30), { code: 'OUTSIDE_MOROCCO' })
})

test('the nominal EPSG:1166 value is not a guarantee, even within its extent', () => {
  const r = toWgs84(500000, 300000, 1)
  assert.equal(r.accuracyM, 7)
  assert.equal(r.accuracySource, 'EPSG:1166')
  assert.equal(r.outsideExtent, false)
  assert.equal(r.accuracyGuaranteed, false)
  assert.deepEqual(r.warnings, [])
})

test('zones III and IV: explicit warning outside the EPSG:1166 extent', () => {
  for (const [lon, lat, zone] of [[-13.2033, 27.1253, 3], [-17.1, 20.77, 4]]) {
    const r = fromWgs84(lon, lat, zone)
    assert.equal(r.outsideExtent, true)
    assert.equal(r.accuracyGuaranteed, false)
    assert.equal(r.accuracyM, 7)
    assert.match(r.warnings[0], /Outside the published extent of EPSG:1166/)
    assert.match(r.warnings[0], /extrapolated/)
  }
})

test('zone forced far from its range: distortion warning', () => {
  const r = fromWgs84(-7.5898, 33.5731, 4)
  assert.ok(r.warnings.some(a => /normal range/.test(a)))
})
