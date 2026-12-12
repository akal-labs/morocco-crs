import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const racine = new URL('../', import.meta.url)
for (const [fichier, nombre] of [['AGENTS.md', 5], ['README.md', 2]]) {
  const texte = readFileSync(new URL(fichier, racine), 'utf8')
  const exemples = [...texte.matchAll(/^```js\n([\s\S]*?)^```$/gm)].map(m => m[1])
  test(`${fichier} : ${nombre} exemples JS complets`, () => assert.equal(exemples.length, nombre))
  for (const [i, code] of exemples.entries()) {
    test(`${fichier} : l’exemple JS ${i + 1} fonctionne avec l’import du paquet`, () => {
      const resultat = spawnSync(process.execPath, ['--input-type=module', '--eval', code], {
        cwd: racine, encoding: 'utf8'
      })
      assert.ifError(resultat.error)
      assert.equal(resultat.status, 0, resultat.stderr)
    })
  }
}

test('le paquet est privé, autonome et annonce exactement les codes testés', async () => {
  const lire = chemin => JSON.parse(readFileSync(new URL(chemin, racine), 'utf8'))
  const paquet = lire('package.json')
  const lock = lire('package-lock.json')
  assert.equal(paquet.private, true)
  for (const cle of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    assert.deepEqual(paquet[cle] ?? {}, {})
  }
  assert.deepEqual(Object.keys(lock.packages), [''])
  const api = await import('@akal-labs/morocco-crs')
  const codes = new Set(['EPSG:4326', api.MERCHICH_GEOGRAPHIQUE.code, ...api.ZONES.map(z => z.code),
    ...api.ZONES_UTM.map(f => api.versUtm(-6, 33.5, f).code)])
  assert.deepEqual(new Set(paquet.keywords.filter(m => m.startsWith('epsg-'))),
    new Set([...codes].map(c => c.toLowerCase().replace(':', '-'))))
})
