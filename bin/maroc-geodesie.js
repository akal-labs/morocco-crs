#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import {
  versWgs84, depuisWgs84, lireDms, formaterDms, trouverZone, ErreurGeodesie
} from '../src/index.js'

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version

const AIDE = `maroc-geodesie ${version} : conversion Lambert Merchich <-> WGS 84

Usage
  maroc-geodesie <zone> <X> <Y>              Lambert Merchich (mètres) vers WGS 84
  maroc-geodesie --inverse <zone|auto> <lon> <lat>   WGS 84 vers Lambert Merchich

Zone : 1 à 4, I à IV, ou code EPSG (26191, 26192, 26194, 26195). « auto » (avec --inverse) la choisit par latitude.
Longitude puis latitude : degrés décimaux ou DMS (33°18'00"N, "5 24 0 W", ...). Avec des lettres, l'ordre « N/S puis E/W » est reconnu aussi.

Options
  --inverse   sens WGS 84 vers Lambert
  --dms       sortie en degrés-minutes-secondes
  --json      sortie JSON (métadonnées EPSG et avertissements compris)
  --aide      cette aide        --version   numéro de version

Exemples
  maroc-geodesie 26191 500000 300000
  maroc-geodesie --inverse 26191 -5.4 33.3
  maroc-geodesie --inverse auto "33°18'N" "5°24'W" --json

Valeur nominale EPSG:1166 : 7 m, sans garantie sur le terrain. Avertissement hors emprise.
Codes de sortie : 0 succès, 1 erreur de calcul ou de saisie, 2 usage incorrect.
`

const OPTIONS = new Set(['--inverse', '--dms', '--json', '--aide', '--help', '--version'])

const analyser = argv => {
  const options = new Set()
  const positionnels = []
  for (const a of argv) {
    if (a.startsWith('--')) {
      if (!OPTIONS.has(a)) throw Object.assign(new Error(`Option inconnue : ${a}`), { usage: true })
      options.add(a)
    } else positionnels.push(a)
  }
  return { options, positionnels }
}

const nombre = (texte, nom) => {
  const v = Number(texte.replace(',', '.'))
  if (texte.trim() === '' || !Number.isFinite(v)) throw new ErreurGeodesie('ENTREE_INVALIDE', `${nom} : nombre attendu (reçu « ${texte} »).`)
  return v
}

const principal = argv => {
  const { options, positionnels } = analyser(argv)
  if (options.has('--aide') || options.has('--help')) return console.log(AIDE)
  if (options.has('--version')) return console.log(version)
  if (positionnels.length !== 3) throw Object.assign(new Error('Trois arguments attendus : <zone> <X> <Y>.'), { usage: true })
  const [zoneTexte, a, b] = positionnels
  const json = options.has('--json')
  const dms = options.has('--dms')

  let resultat
  if (options.has('--inverse')) {
    // Ordre « longitude latitude » par défaut ; si les lettres disent « N/S puis E/W/O », l'ordre est inversé.
    const inverse = /[NS]/i.test(a) && /[EWO]/i.test(b)
    const lon = lireDms(inverse ? b : a, 'lon')
    const lat = lireDms(inverse ? a : b, 'lat')
    resultat = depuisWgs84(lon, lat, zoneTexte === 'auto' ? undefined : zoneTexte)
    resultat.entree = { lon, lat }
  } else {
    resultat = versWgs84(nombre(a, 'X'), nombre(b, 'Y'), zoneTexte)
    resultat.entree = { x: nombre(a, 'X'), y: nombre(b, 'Y') }
  }

  if (json) return console.log(JSON.stringify(resultat, null, 2))
  const zone = trouverZone(resultat.zone)
  const lignes = [`${zone.code}  ${zone.nom} (zone ${['I', 'II', 'III', 'IV'][zone.zone - 1]})`]
  if (options.has('--inverse')) {
    lignes.push(`X  ${resultat.x.toFixed(3)} m`, `Y  ${resultat.y.toFixed(3)} m`)
  } else if (dms) {
    lignes.push(`latitude   ${formaterDms(resultat.lat, 'lat')}`, `longitude  ${formaterDms(resultat.lon, 'lon')}`)
  } else {
    lignes.push(`latitude   ${resultat.lat.toFixed(9)}`, `longitude  ${resultat.lon.toFixed(9)}`)
  }
  lignes.push(`valeur nominale  ${resultat.precisionM} m (${resultat.sourcePrecision}), sans garantie sur le terrain`)
  for (const w of resultat.avertissements) lignes.push(`attention  ${w}`)
  console.log(lignes.join('\n'))
}

try {
  principal(process.argv.slice(2))
} catch (e) {
  if (e.usage) {
    console.error(`${e.message}\nEssayez : maroc-geodesie --aide`)
    process.exit(2)
  }
  if (e instanceof ErreurGeodesie) {
    console.error(`Erreur : ${e.message}`)
    process.exit(1)
  }
  throw e
}
