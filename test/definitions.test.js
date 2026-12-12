import { test } from 'node:test'
import assert from 'node:assert/strict'
import { enregistrer, ZONES, MERCHICH_GEOGRAPHIQUE, versWgs84 } from '../src/index.js'

test('les quatre zones : paramètres EPSG (projinfo, PROJ 8.2.1)', () => {
  const attendu = [
    ['EPSG:26191', 33.3, 0.999625769, 500000, 300000],
    ['EPSG:26192', 29.7, 0.999615596, 500000, 300000],
    ['EPSG:26194', 26.1, 0.999616304, 1200000, 400000],
    ['EPSG:26195', 22.5, 0.999616437, 1500000, 400000]
  ]
  assert.deepEqual(ZONES.map(z => [z.code, z.latOrigine, z.k0, z.x0, z.y0]), attendu)
  for (const z of ZONES) {
    for (const terme of ['+a=6378249.2', '+rf=293.4660212936269', '+towgs84=31,146,47,0,0,0,0', '+lon_0=-5.4']) {
      assert.ok(z.definition.includes(terme), `${z.code} : ${terme}`)
    }
  }
})

test('enregistrer ajoute les huit définitions à l’instance fournie et la retourne', () => {
  const p = { registre: new Map(), defs(code, definition) { this.registre.set(code, definition) } }
  assert.equal(enregistrer(p), p)
  assert.deepEqual([...p.registre], [
    ...ZONES.map(z => [z.code, z.definition]),
    [MERCHICH_GEOGRAPHIQUE.code, MERCHICH_GEOGRAPHIQUE.definition],
    ...[28, 29, 30].map(f => [`EPSG:${32600 + f}`, `+proj=utm +zone=${f} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`])
  ])
})

test('les définitions sont figées', () => {
  assert.throws(() => { 'use strict'; ZONES[0].code = 'x' }, TypeError)
  assert.equal(versWgs84(500000, 300000, 1).code, 'EPSG:26191')
})
