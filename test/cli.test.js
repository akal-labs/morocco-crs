import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const bin = new URL('../bin/maroc-geodesie.js', import.meta.url).pathname
const lancer = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' })

test('CLI : Lambert vers WGS 84', () => {
  const r = lancer('26191', '500000', '300000')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /latitude\s+33\.297381179/)
  assert.match(r.stdout, /longitude\s+-5\.398408087/)
  assert.match(r.stdout, /7 m \(EPSG:1166\)/)
})

test('CLI : --dms', () => {
  const r = lancer('1', '500000', '300000', '--dms')
  assert.match(r.stdout, /33°17'50\.57"N/)
  assert.match(r.stdout, /5°23'54\.27"W/)
})

test('CLI : --inverse --json avec zone automatique et DMS', () => {
  const r = lancer('--inverse', 'auto', "5°24'00\"W", "33°18'00\"N", '--json')
  assert.equal(r.status, 0)
  const j = JSON.parse(r.stdout)
  assert.equal(j.code, 'EPSG:26191')
  assert.ok(Math.abs(j.x - 499851.785) < 0.01)
  assert.equal(j.precisionM, 7)
  assert.equal(j.precisionGarantie, false)
})

test('CLI : zone III, avertissement visible', () => {
  const r = lancer('--inverse', 'auto', '-13.2033', '27.1253')
  assert.match(r.stdout, /sans garantie sur le terrain/)
  assert.match(r.stdout, /Hors de l'emprise/)
})

test('CLI : erreurs claires et codes de sortie', () => {
  const horsMaroc = lancer('--inverse', 'auto', '2.35', '48.85')
  assert.equal(horsMaroc.status, 1)
  assert.match(horsMaroc.stderr, /hors du Maroc/)
  assert.equal(lancer('26193', '1', '2').status, 1)
  assert.equal(lancer().status, 2)
  assert.equal(lancer('--zzz').status, 2)
  assert.equal(lancer('--aide').status, 0)
})
