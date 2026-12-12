import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { depuisWgs84, versWgs84, wgs84VersMerchich, merchichVersWgs84, versUtm, depuisUtm } from '../src/index.js'
import { metres } from './distance.mjs'

const { proj, points } = JSON.parse(readFileSync(new URL('../test/fixtures/cs2cs.json', import.meta.url), 'utf8'))
assert.equal(points.length, 30, 'Nombre de points de contrôle incomplet')

// Tolérances en mm : écarts numériques avec le même modèle, pas précision terrain.
const comparaisons = [
  ['WGS 84 -> Lambert', 1, p => {
    const r = depuisWgs84(p.lon, p.lat)
    assert.equal(r.zone, p.zone, p.nom)
    return Math.hypot(r.x - p.x, r.y - p.y)
  }],
  ['Lambert -> WGS 84', 0.1, p => {
    const r = versWgs84(p.x, p.y, p.zone)
    return metres(r.lon, r.lat, p.lonRetour, p.latRetour)
  }],
  ['WGS 84 -> Merchich', 1, p => {
    const r = wgs84VersMerchich(p.lon, p.lat)
    return metres(r.lon, r.lat, p.merchichLon, p.merchichLat)
  }],
  ['Merchich -> WGS 84', 0.1, p => {
    const r = merchichVersWgs84(p.merchichLon, p.merchichLat)
    return metres(r.lon, r.lat, p.merchichRetourLon, p.merchichRetourLat)
  }],
  ['WGS 84 -> UTM', 1, p => {
    const r = versUtm(p.lon, p.lat)
    assert.equal(r.fuseau, p.utm.fuseau, p.nom)
    return Math.hypot(r.est - p.utm.est, r.nord - p.utm.nord)
  }],
  ['UTM -> WGS 84', 0.1, p => {
    const r = depuisUtm(p.utm.est, p.utm.nord, p.utm.fuseau)
    return metres(r.lon, r.lat, p.utm.lonRetour, p.utm.latRetour)
  }]
]

console.log(`PROJ ${proj} (référence figée) : ${points.length} points synthétiques.`)
for (const [nom, tolMm, distance] of comparaisons) {
  let maxMm = 0
  for (const point of points) {
    const mm = distance(point) * 1_000
    assert.ok(Number.isFinite(mm) && mm <= tolMm, `${point.nom} / ${nom} : ${mm} mm (limite ${tolMm} mm)`)
    maxMm = Math.max(maxMm, mm)
  }
  console.log(`${nom} : max ${maxMm.toExponential(3)} mm (limite ${tolMm} mm)`)
}
console.log(`${points.length * comparaisons.length} comparaisons réussies ; aucune mesure terrain.`)
