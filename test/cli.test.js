import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const bin = new URL('../bin/morocco-crs.js', import.meta.url).pathname
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' })

test('CLI: Lambert to WGS 84', () => {
  const r = run('26191', '500000', '300000')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /latitude\s+33\.297381179/)
  assert.match(r.stdout, /longitude\s+-5\.398408087/)
  assert.match(r.stdout, /7 m \(EPSG:1166\)/)
})

test('CLI: --dms', () => {
  const r = run('1', '500000', '300000', '--dms')
  assert.match(r.stdout, /33°17'50\.57"N/)
  assert.match(r.stdout, /5°23'54\.27"W/)
})

test('CLI: --inverse --json with automatic zone and DMS', () => {
  const r = run('--inverse', 'auto', "5°24'00\"W", "33°18'00\"N", '--json')
  assert.equal(r.status, 0)
  const j = JSON.parse(r.stdout)
  assert.equal(j.code, 'EPSG:26191')
  assert.ok(Math.abs(j.x - 499851.785) < 0.01)
  assert.equal(j.accuracyM, 7)
  assert.equal(j.accuracyGuaranteed, false)
})

test('CLI: zone III, visible warning', () => {
  const r = run('--inverse', 'auto', '-13.2033', '27.1253')
  assert.match(r.stdout, /no guarantee on the ground/)
  assert.match(r.stdout, /Outside the published extent/)
})

test('CLI: clear errors and exit codes', () => {
  const outside = run('--inverse', 'auto', '2.35', '48.85')
  assert.equal(outside.status, 1)
  assert.match(outside.stderr, /outside Morocco/)
  assert.equal(run('26193', '1', '2').status, 1)
  assert.equal(run().status, 2)
  assert.equal(run('--zzz').status, 2)
  assert.equal(run('--help').status, 0)
})
