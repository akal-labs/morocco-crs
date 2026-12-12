import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fromWgs84, toWgs84, wgs84ToMerchich, merchichToWgs84, toUtm, fromUtm } from '../src/index.js'
import { metres } from './distance.mjs'

const { proj, points } = JSON.parse(readFileSync(new URL('../test/fixtures/cs2cs.json', import.meta.url), 'utf8'))
assert.equal(points.length, 30, 'Incomplete control point count')

// Tolerances in mm: numerical differences with the same model, not field accuracy.
const comparisons = [
  ['WGS 84 -> Lambert', 1, p => {
    const r = fromWgs84(p.lon, p.lat)
    assert.equal(r.zone, p.zone, p.name)
    return Math.hypot(r.x - p.x, r.y - p.y)
  }],
  ['Lambert -> WGS 84', 0.1, p => {
    const r = toWgs84(p.x, p.y, p.zone)
    return metres(r.lon, r.lat, p.lonBack, p.latBack)
  }],
  ['WGS 84 -> Merchich', 1, p => {
    const r = wgs84ToMerchich(p.lon, p.lat)
    return metres(r.lon, r.lat, p.merchichLon, p.merchichLat)
  }],
  ['Merchich -> WGS 84', 0.1, p => {
    const r = merchichToWgs84(p.merchichLon, p.merchichLat)
    return metres(r.lon, r.lat, p.merchichBackLon, p.merchichBackLat)
  }],
  ['WGS 84 -> UTM', 1, p => {
    const r = toUtm(p.lon, p.lat)
    assert.equal(r.zone, p.utm.zone, p.name)
    return Math.hypot(r.easting - p.utm.easting, r.northing - p.utm.northing)
  }],
  ['UTM -> WGS 84', 0.1, p => {
    const r = fromUtm(p.utm.easting, p.utm.northing, p.utm.zone)
    return metres(r.lon, r.lat, p.utm.lonBack, p.utm.latBack)
  }]
]

console.log(`PROJ ${proj} (frozen reference): ${points.length} synthetic points.`)
for (const [label, tolMm, distance] of comparisons) {
  let maxMm = 0
  for (const point of points) {
    const mm = distance(point) * 1_000
    assert.ok(Number.isFinite(mm) && mm <= tolMm, `${point.name} / ${label}: ${mm} mm (limit ${tolMm} mm)`)
    maxMm = Math.max(maxMm, mm)
  }
  console.log(`${label}: max ${maxMm.toExponential(3)} mm (limit ${tolMm} mm)`)
}
console.log(`${points.length * comparisons.length} comparisons passed; no field measurement.`)
