import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register, ZONES, MERCHICH_GEOGRAPHIC, toWgs84 } from '../src/index.js'

test('the four zones: EPSG parameters (projinfo, PROJ 8.2.1)', () => {
  const expected = [
    ['EPSG:26191', 33.3, 0.999625769, 500000, 300000],
    ['EPSG:26192', 29.7, 0.999615596, 500000, 300000],
    ['EPSG:26194', 26.1, 0.999616304, 1200000, 400000],
    ['EPSG:26195', 22.5, 0.999616437, 1500000, 400000]
  ]
  assert.deepEqual(ZONES.map(z => [z.code, z.latOrigin, z.k0, z.x0, z.y0]), expected)
  for (const z of ZONES) {
    for (const term of ['+a=6378249.2', '+rf=293.4660212936269', '+towgs84=31,146,47,0,0,0,0', '+lon_0=-5.4']) {
      assert.ok(z.definition.includes(term), `${z.code}: ${term}`)
    }
  }
})

test('register adds the eight definitions to the supplied instance and returns it', () => {
  const p = { registry: new Map(), defs(code, definition) { this.registry.set(code, definition) } }
  assert.equal(register(p), p)
  assert.deepEqual([...p.registry], [
    ...ZONES.map(z => [z.code, z.definition]),
    [MERCHICH_GEOGRAPHIC.code, MERCHICH_GEOGRAPHIC.definition],
    ...[28, 29, 30].map(f => [`EPSG:${32600 + f}`, `+proj=utm +zone=${f} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`])
  ])
})

test('the definitions are frozen', () => {
  assert.throws(() => { 'use strict'; ZONES[0].code = 'x' }, TypeError)
  assert.equal(toWgs84(500000, 300000, 1).code, 'EPSG:26191')
})
