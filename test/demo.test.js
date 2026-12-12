import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { toWgs84, fromWgs84 } from '../src/index.js'

const html = readFileSync(new URL('../demo/index.html', import.meta.url), 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])

test('demo: no external resource', () => {
  assert.equal(/<script[^>]+src=|<link[^>]+href="(?!data:)|@import|url\(\s*['"]?https?:/i.test(html), false)
  assert.equal(/https?:\/\//.test(html.replace(/\/\*[\s\S]*?\*\//g, '')), false, 'no URL outside comments')
})

test('demo: license notice of the embedded library', () => {
  const license = readFileSync(new URL('../LICENSE', import.meta.url), 'utf8').trim()
  assert.ok(scripts[0].includes(`morocco-crs/LICENSE\n${license}`))
})

test('demo: the embedded library gives the same results as src/', () => {
  const win = {}
  const context = vm.createContext({ window: win, console })
  vm.runInContext(scripts[0], context)
  const M = win.MoroccoCrs
  const a = M.toWgs84(500000, 300000, 1)
  const b = toWgs84(500000, 300000, 1)
  assert.equal(a.lon, b.lon)
  assert.equal(a.lat, b.lat)
  const c = M.fromWgs84(-13.2033, 27.1253)
  assert.equal(c.x, fromWgs84(-13.2033, 27.1253).x)
  assert.equal(c.outsideExtent, true)
})
