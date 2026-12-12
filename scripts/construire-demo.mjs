// Construit demo/index.html : un seul fichier, bibliothèque embarquée, aucun CDN.
// Les modules de src/ sont concaténés après retrait des lignes import/export.
import { readFileSync, writeFileSync } from 'node:fs'

const racine = new URL('../', import.meta.url)
const lire = chemin => readFileSync(new URL(chemin, racine), 'utf8')
const version = JSON.parse(lire('package.json')).version
const notice = 'morocco-crs/LICENSE\n' + lire('LICENSE').trim()
if (/\*\/|<\/script/i.test(notice)) throw new Error('Notice incompatible avec un commentaire dans la démo.')

const ORDRE = ['erreurs', 'definitions', 'zones', 'projections', 'conversion', 'dms']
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
const bibliotheque = `/*\n${notice}\n*/\n(function () {\n'use strict'\n${modules}\nwindow.MoroccoCrs = { ${exposes.join(', ')} }\n})()`

if (/<\/script/i.test(bibliotheque)) throw new Error('La bibliothèque contient « </script » : intégration impossible.')
const html = lire('demo/modele.html')
  .replace('/*__BIBLIOTHEQUE__*/', () => bibliotheque)
  .replace('__VERSION__', version)
writeFileSync(new URL('demo/index.html', racine), html)
console.log(`demo/index.html : ${(html.length / 1024).toFixed(0)} Kio`)
