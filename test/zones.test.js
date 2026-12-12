import { test } from 'node:test'
import assert from 'node:assert/strict'
import { zoneLambert, trouverZone, depuisWgs84, versWgs84, versUtm, depuisUtm, ErreurGeodesie, ZONES } from '../src/index.js'
import { fixture } from './aide.js'

test('choix de zone : points de contrôle', () => {
  for (const p of fixture.points) assert.equal(zoneLambert(p.lon, p.lat).zone, p.zone, p.nom)
})

test('limites exactes : 31,5, 27,9 et 24,3 °N appartiennent à la zone du nord', () => {
  assert.equal(zoneLambert(-7, 31.5).zone, 1)
  assert.equal(zoneLambert(-7, 31.4999999).zone, 2)
  assert.equal(zoneLambert(-12, 27.9).zone, 2)
  assert.equal(zoneLambert(-12, 27.8999999).zone, 3)
  assert.equal(zoneLambert(-14, 24.3).zone, 3)
  assert.equal(zoneLambert(-14, 24.2999999).zone, 4)
})

test('les quatre zones portent les codes EPSG attendus et excluent EPSG:26193 (obsolète)', () => {
  assert.deepEqual(ZONES.map(z => z.code), ['EPSG:26191', 'EPSG:26192', 'EPSG:26194', 'EPSG:26195'])
  assert.throws(() => trouverZone(26193), { code: 'ZONE_INCONNUE' })
})

test('trouverZone accepte numéro, chiffres romains, code et code EPSG', () => {
  for (const id of [1, 'I', 'i', 26191, '26191', 'EPSG:26191']) assert.equal(trouverZone(id).code, 'EPSG:26191', String(id))
  for (const id of [4, 'IV', 26195, 'epsg:26195']) assert.equal(trouverZone(id).code, 'EPSG:26195', String(id))
})

test('hors Maroc : erreur claire et code stable', () => {
  for (const [lon, lat] of [[2.3522, 48.8566], [-3.7038, 40.4168], [-74, 40.7], [0, 0], [-6.85, 38.5]]) {
    assert.throws(() => zoneLambert(lon, lat), e => e instanceof ErreurGeodesie && e.code === 'HORS_MAROC' && /hors du Maroc/.test(e.message))
    assert.throws(() => depuisWgs84(lon, lat), { code: 'HORS_MAROC' })
    assert.throws(() => versUtm(lon, lat), { code: 'HORS_MAROC' })
  }
})

test('Lambert absurde : erreur plutôt qu\'une position fausse', () => {
  assert.throws(() => versWgs84(50_000_000, 0, 1), { code: 'HORS_MAROC' })
  assert.throws(() => versWgs84(-3_000_000, 5_000_000, 2), { code: 'HORS_MAROC' })
})

test('entrées invalides', () => {
  for (const mauvais of [NaN, Infinity, '1', null, undefined]) {
    assert.throws(() => versWgs84(mauvais, 300000, 1), { code: 'ENTREE_INVALIDE' })
    assert.throws(() => depuisWgs84(-5, mauvais), { code: 'ENTREE_INVALIDE' })
  }
  assert.throws(() => versWgs84(500000, 300000, 5), { code: 'ZONE_INCONNUE' })
})

test('UTM : fuseaux 28 à 30 seulement', () => {
  assert.equal(versUtm(-16, 28).fuseau, 28)
  assert.equal(versUtm(-9, 31).fuseau, 29)
  assert.equal(versUtm(-3, 34).fuseau, 30)
  assert.throws(() => depuisUtm(500000, 3000000, 31), { code: 'ZONE_INCONNUE' })
  assert.throws(() => versUtm(-9, 31, 33), { code: 'ZONE_INCONNUE' })
})
