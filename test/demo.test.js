import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { versWgs84, depuisWgs84 } from '../src/index.js'

const html = readFileSync(new URL('../demo/index.html', import.meta.url), 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])

test('démo : aucune ressource externe', () => {
  assert.equal(/<script[^>]+src=|<link[^>]+href="(?!data:)|@import|url\(\s*['"]?https?:/i.test(html), false)
  assert.equal(/https?:\/\//.test(html.replace(/\/\*[\s\S]*?\*\//g, '')), false, 'aucune URL hors commentaires')
})

test('démo : notices de licence des composants embarqués', () => {
  for (const notice of ['maroc-geodesie/LICENSE', 'proj4/LICENSE.md', 'mgrs/license.md', 'wkt-parser/LICENSE.md']) {
    assert.ok(scripts[0].includes(notice), notice)
  }
})

test('démo : la bibliothèque embarquée donne les mêmes résultats que src/', () => {
  const fenetre = {}
  const contexte = vm.createContext({ window: fenetre, console })
  contexte.self = contexte
  vm.runInContext(scripts[0], contexte)
  vm.runInContext(scripts[1], contexte)
  const M = fenetre.MarocGeodesie
  const a = M.versWgs84(500000, 300000, 1)
  const b = versWgs84(500000, 300000, 1)
  assert.equal(a.lon, b.lon)
  assert.equal(a.lat, b.lat)
  const c = M.depuisWgs84(-13.2033, 27.1253)
  assert.equal(c.x, depuisWgs84(-13.2033, 27.1253).x)
  assert.equal(c.horsEmprise, true)
})
