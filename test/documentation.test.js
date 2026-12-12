import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const root = new URL('../', import.meta.url)
for (const [file, count] of [['AGENTS.md', 5], ['README.md', 2]]) {
  const texte = readFileSync(new URL(file, root), 'utf8')
  const examples = [...texte.matchAll(/^```js\n([\s\S]*?)^```$/gm)].map(m => m[1])
  test(`${file}: ${count} complete JS examples`, () => assert.equal(examples.length, count))
  for (const [i, code] of examples.entries()) {
    test(`${file}: JS example ${i + 1} works with the package import`, () => {
      const result = spawnSync(process.execPath, ['--input-type=module', '--eval', code], {
        cwd: root, encoding: 'utf8'
      })
      assert.ifError(result.error)
      assert.equal(result.status, 0, result.stderr)
    })
  }
}

test('the package is private, self-contained and advertises exactly the tested codes', async () => {
  const readJson = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
  const pkg = readJson('package.json')
  const lock = readJson('package-lock.json')
  assert.equal(pkg.private, true)
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    assert.deepEqual(pkg[key] ?? {}, {})
  }
  assert.deepEqual(Object.keys(lock.packages), [''])
  const api = await import('@akal-labs/morocco-crs')
  const codes = new Set(['EPSG:4326', api.MERCHICH_GEOGRAPHIC.code, ...api.ZONES.map(z => z.code),
    ...api.UTM_ZONES.map(f => api.toUtm(-6, 33.5, f).code)])
  assert.deepEqual(new Set(pkg.keywords.filter(m => m.startsWith('epsg-'))),
    new Set([...codes].map(c => c.toLowerCase().replace(':', '-'))))
})
