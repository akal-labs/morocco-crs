import { test } from 'node:test'
import assert from 'node:assert/strict'
import { versWgs84, depuisWgs84, merchichVersWgs84, wgs84VersMerchich, versUtm, depuisUtm } from '../src/index.js'
import { fixture, metres } from './aide.js'

for (const p of fixture.points) {
  test(`${p.nom} : WGS 84 vers Lambert zone ${p.zone}, écart avec cs2cs < 1 mm`, () => {
    const r = depuisWgs84(p.lon, p.lat, p.zone)
    assert.ok(Math.hypot(r.x - p.x, r.y - p.y) < 0.001, `x,y = ${r.x}, ${r.y} contre ${p.x}, ${p.y}`)
    assert.equal(r.zone, p.zone)
  })

  test(`${p.nom} : Lambert vers WGS 84, écart avec cs2cs < 0,1 mm`, () => {
    const r = versWgs84(p.x, p.y, p.zone)
    assert.ok(metres(r.lon, r.lat, p.lonRetour, p.latRetour) < 0.0001, `${r.lon}, ${r.lat} contre ${p.lonRetour}, ${p.latRetour}`)
  })

  test(`${p.nom} : aller-retour Lambert, < 5 mm (le résidu existe aussi chez PROJ)`, () => {
    const a = depuisWgs84(p.lon, p.lat)
    assert.equal(a.zone, p.zone, 'zone choisie automatiquement')
    const b = versWgs84(a.x, a.y, a.zone)
    assert.ok(metres(b.lon, b.lat, p.lon, p.lat) < 0.005)
  })

  test(`${p.nom} : Merchich géographique, écart avec cs2cs < 1 mm (aller) et < 0,1 mm (retour)`, () => {
    const m = wgs84VersMerchich(p.lon, p.lat)
    assert.ok(metres(m.lon, m.lat, p.merchichLon, p.merchichLat) < 0.001)
    const w = merchichVersWgs84(p.merchichLon, p.merchichLat)
    assert.ok(metres(w.lon, w.lat, p.merchichRetourLon, p.merchichRetourLat) < 0.0001)
    const aller = merchichVersWgs84(m.lon, m.lat)
    assert.ok(metres(aller.lon, aller.lat, p.lon, p.lat) < 0.005)
  })

  test(`${p.nom} : UTM fuseau ${p.utm.fuseau}, écart avec cs2cs < 1 mm`, () => {
    const u = versUtm(p.lon, p.lat)
    assert.equal(u.fuseau, p.utm.fuseau)
    assert.ok(Math.hypot(u.est - p.utm.est, u.nord - p.utm.nord) < 0.001)
    const w = depuisUtm(u.est, u.nord, u.fuseau)
    assert.ok(metres(w.lon, w.lat, p.lon, p.lat) < 0.001)
  })
}

test('UTM : les trois fuseaux forcés fonctionnent aux extrémités de l’emprise', () => {
  for (const [lon, lat] of [[-17.16, 20.71], [-1.01, 35.97]]) {
    for (const fuseau of [28, 29, 30]) {
      const u = versUtm(lon, lat, fuseau)
      assert.equal(u.code, `EPSG:${32600 + fuseau}`)
      const w = depuisUtm(u.est, u.nord, fuseau)
      assert.ok(metres(w.lon, w.lat, lon, lat) < 0.0001)
    }
  }
})

test('UTM inverse : rejette les valeurs absurdes sans repliement périodique', () => {
  assert.throws(() => depuisUtm(500000, 44_000_000, 30), { code: 'HORS_MAROC' })
  assert.throws(() => depuisUtm(1e100, 4_000_000, 30), { code: 'HORS_MAROC' })
})

test('la valeur nominale EPSG:1166 n’est pas une garantie, même dans son emprise', () => {
  const r = versWgs84(500000, 300000, 1)
  assert.equal(r.precisionM, 7)
  assert.equal(r.sourcePrecision, 'EPSG:1166')
  assert.equal(r.horsEmprise, false)
  assert.equal(r.precisionGarantie, false)
  assert.deepEqual(r.avertissements, [])
})

test('zones III et IV : avertissement explicite hors emprise d\'EPSG:1166', () => {
  for (const [lon, lat, zone] of [[-13.2033, 27.1253, 3], [-17.1, 20.77, 4]]) {
    const r = depuisWgs84(lon, lat, zone)
    assert.equal(r.horsEmprise, true)
    assert.equal(r.precisionGarantie, false)
    assert.equal(r.precisionM, 7)
    assert.match(r.avertissements[0], /Hors de l'emprise publiée d'EPSG:1166/)
    assert.match(r.avertissements[0], /extrapolée/)
  }
})

test('zone forcée loin de sa plage : avertissement de distorsion', () => {
  const r = depuisWgs84(-7.5898, 33.5731, 4)
  assert.ok(r.avertissements.some(a => /plage normale/.test(a)))
})
