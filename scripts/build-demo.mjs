// Builds demo/index.html: a single file, library embedded, no CDN.
// The src/ modules are concatenated after stripping import/export lines.
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const version = JSON.parse(read('package.json')).version
const notice = 'morocco-crs/LICENSE\n' + read('LICENSE').trim()
if (/\*\/|<\/script/i.test(notice)) throw new Error('The license notice cannot be embedded in a demo comment.')

const ORDER = ['errors', 'definitions', 'zones', 'projections', 'conversion', 'dms']
const modules = ORDER.map(name => {
  const source = read(`src/${name}.js`)
  return source
    .replace(/^import[\s\S]*?from\s+'[^']+'\n/gm, '')
    .replace(/^export (const|class|function) /gm, '$1 ')
}).join('\n')

const exposed = [
  'GeodesyError', 'ZONES', 'register', 'findZone', 'lambertZone', 'toWgs84', 'fromWgs84',
  'toUtm', 'fromUtm', 'merchichToWgs84', 'wgs84ToMerchich', 'formatDms', 'formatPosition', 'parseDms'
]
const library = `/*\n${notice}\n*/\n(function () {\n'use strict'\n${modules}\nwindow.MoroccoCrs = { ${exposed.join(', ')} }\n})()`

if (/<\/script/i.test(library)) throw new Error('The library contains "</script": it cannot be embedded.')
const html = read('demo/template.html')
  .replace('/*__LIBRARY__*/', () => library)
  .replace('__VERSION__', version)
writeFileSync(new URL('demo/index.html', root), html)
console.log(`demo/index.html: ${(html.length / 1024).toFixed(0)} KiB`)
