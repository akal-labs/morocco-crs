import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formaterDms, formaterPosition, lireDms } from '../src/index.js'

test('formatage avec hémisphère', () => {
  assert.equal(formaterDms(33.3, 'lat'), '33°18\'00.00"N')
  assert.equal(formaterDms(-5.4, 'lon'), '5°24\'00.00"W')
  assert.equal(formaterDms(-26.1, 'lat'), '26°06\'00.00"S')
  assert.equal(formaterDms(5.4, 'lon'), '5°24\'00.00"E')
  assert.equal(formaterDms(0, 'lat'), '0°00\'00.00"N')
})

test('formatage signé et décimales', () => {
  assert.equal(formaterDms(-5.4, 'lon', { hemisphere: false }), '-5°24\'00.00"')
  assert.equal(formaterDms(33.123456, 'lat', { decimales: 0 }), '33°07\'24"N')
  assert.equal(formaterDms(33.123456, 'lat', { decimales: 4 }), '33°07\'24.4416"N')
})

test('arrondi des secondes propagé aux minutes et aux degrés', () => {
  assert.equal(formaterDms(33.99999999, 'lat'), '34°00\'00.00"N')
  assert.equal(formaterDms(33.99999999, 'lat', { decimales: 0 }), '34°00\'00"N')
  assert.equal(formaterDms(-5.999999999, 'lon'), '6°00\'00.00"W')
})

test('un zéro négatif après arrondi ne porte pas de signe', () => {
  assert.equal(formaterDms(-1e-9, 'lon', { hemisphere: false }), '0°00\'00.00"')
})

test('formaterPosition : latitude puis longitude', () => {
  assert.equal(formaterPosition({ lon: -5.4, lat: 33.3 }), '33°18\'00.00"N 5°24\'00.00"W')
})

test('lecture : formes courantes', () => {
  assert.equal(lireDms('33°18\'00"N'), 33.3)
  assert.equal(lireDms('33°18\'00.00"N', 'lat'), 33.3)
  assert.ok(Math.abs(lireDms('5°24\'00"W') + 5.4) < 1e-12)
  assert.ok(Math.abs(lireDms('5 24 0 O', 'lon') + 5.4) < 1e-12)
  assert.ok(Math.abs(lireDms('W 5 24 0') + 5.4) < 1e-12)
  assert.ok(Math.abs(lireDms('-5°24\'') + 5.4) < 1e-12)
  assert.equal(lireDms('N 33 18 0'), 33.3)
  assert.equal(lireDms('33,3 N'), 33.3)
  assert.equal(lireDms('26°06\'S'), -26.1)
  assert.equal(lireDms("33°18''N"), 33.3)
})

test('lecture : aller-retour avec le formatage', () => {
  for (const v of [-17.1, -5.8128, 20.77, 35.7673, 0, 27.1253]) {
    const axe = Math.abs(v) <= 90 ? 'lat' : 'lon'
    assert.ok(Math.abs(lireDms(formaterDms(v, axe, { decimales: 4 })) - v) < 1e-7, String(v))
  }
})

test('lecture : refus clairs', () => {
  for (const t of ['', '   ', 'abc', '33°75\'00"N', '33°18\'61"N', '-33°N', '33°18\'00"X', '33 N S', '33.5°18\'N', '1 2 3 4']) {
    assert.throws(() => lireDms(t), { code: 'DMS_INVALIDE' }, `« ${t} »`)
  }
  assert.throws(() => lireDms('91°N', 'lat'), { code: 'DMS_INVALIDE' })
  assert.throws(() => lireDms('33°W', 'lat'), { code: 'DMS_INVALIDE' })
  assert.throws(() => lireDms('5°N', 'lon'), { code: 'DMS_INVALIDE' })
  assert.throws(() => lireDms(33.3), { code: 'DMS_INVALIDE' })
})

test('formatage : refus', () => {
  assert.throws(() => formaterDms(91, 'lat'), { code: 'ENTREE_INVALIDE' })
  assert.throws(() => formaterDms(NaN, 'lat'), { code: 'ENTREE_INVALIDE' })
  assert.throws(() => formaterDms(1, 'x'), { code: 'ENTREE_INVALIDE' })
})
