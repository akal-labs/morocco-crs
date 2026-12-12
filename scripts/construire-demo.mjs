// Construit demo/index.html : un seul fichier, proj4 et la bibliothèque embarqués, aucun CDN.
// Modèle : demo/modele.html. Les modules de src/ sont concaténés après retrait des lignes import/export.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const racine = new URL('../', import.meta.url)
const lire = chemin => readFileSync(new URL(chemin, racine), 'utf8')
const require = createRequire(import.meta.url)
const proj4 = readFileSync(require.resolve('proj4/dist/proj4.js'), 'utf8')
const version = JSON.parse(lire('package.json')).version
const licences = ['proj4/LICENSE.md', 'mgrs/license.md', 'wkt-parser/LICENSE.md'].map(chemin =>
  `${chemin}\n${lire(`node_modules/${chemin}`).trim()}`)
const notices = ['maroc-geodesie/LICENSE\n' + lire('LICENSE').trim(), ...licences].join('\n\n')
if (/\*\/|<\/script/i.test(notices)) throw new Error('Notice incompatible avec un commentaire dans la démo.')
const codeProj4 = `/*\n${notices}\n*/\n${proj4}`

const ORDRE = ['erreurs', 'definitions', 'zones', 'conversion', 'dms']
const modules = ORDRE.map(nom => {
  const source = lire(`src/${nom}.js`)
  return source
    .replace(/^import[\s\S]*?from\s+'[^']+'\n/gm, '')
    .replace(/^export (const|class|function) /gm, '$1 ')
}).join('\n')

const exposes = [
  'ErreurGeodesie', 'ZONES', 'enregistrer', 'trouverZone', 'zoneLambert', 'versWgs84', 'depuisWgs84',
  'versUtm', 'depuisUtm', 'merchichVersWgs84', 'wgs84VersMerchich', 'formaterDms', 'formaterPosition', 'lireDms'
]
const bibliotheque = `(function () {\n'use strict'\n${modules}\nwindow.MarocGeodesie = { ${exposes.join(', ')} }\n})()`

for (const [nom, texte] of [['proj4', codeProj4], ['bibliothèque', bibliotheque]]) {
  if (/<\/script/i.test(texte)) throw new Error(`${nom} contient « </script » : intégration impossible.`)
}
const html = lire('demo/modele.html')
  .replace('/*__PROJ4__*/', () => codeProj4)
  .replace('/*__BIBLIOTHEQUE__*/', () => bibliotheque)
  .replace('__VERSION__', version)
writeFileSync(new URL('demo/index.html', racine), html)
console.log(`demo/index.html : ${(html.length / 1024).toFixed(0)} Kio`)
