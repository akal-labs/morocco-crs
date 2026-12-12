// Régénération explicite avec PROJ ; la vérification ordinaire ne lance pas cs2cs.
import { writeFileSync } from 'node:fs'
import { cs2cs, versionProj, PROJ_WGS84, PROJ_LAMBERT, PROJ_MERCHICH } from './cs2cs.mjs'

// Points synthétiques : six croisements sur une grille par zone, puis trois paires aux limites.
const grilles = [
  { zone: 1, longitudes: [-9, -6, -3], latitudes: [32, 35] },
  { zone: 2, longitudes: [-13, -9, -5], latitudes: [28, 30] },
  { zone: 3, longitudes: [-15, -12, -9], latitudes: [25, 27] },
  { zone: 4, longitudes: [-17, -15, -13], latitudes: [21, 23] }
]
const points = grilles.flatMap(({ zone, longitudes, latitudes }) =>
  latitudes.flatMap(lat => longitudes.map(lon => [`Grille ${zone} (${lon}, ${lat})`, lon, lat, zone])))
for (const [zone, lon, lat, dessous] of [[1, -8, 31.5, 31.4999], [2, -12, 27.9, 27.8999], [3, -14, 24.3, 24.2999]]) {
  points.push([`Limite ${zone}/${zone + 1}`, lon, lat, zone],
    [`Sous la limite ${zone}/${zone + 1}`, lon, dessous, zone + 1])
}

const proj = versionProj()
const geo = points.map(([, lon, lat]) => [lon, lat])
const merchich = cs2cs(PROJ_WGS84, PROJ_MERCHICH, geo)
const retourMerchich = cs2cs(PROJ_MERCHICH, PROJ_WGS84, merchich)
const fixture = {
  commentaire: 'Entrées synthétiques définies dans scripts/generer-fixture.mjs ; références calculées par cs2cs (PROJ). Voir bench/README.md.',
  proj,
  points: points.map(([nom, lon, lat, zone], i) => {
    const lambert = PROJ_LAMBERT[zone]
    const [x, y] = cs2cs(PROJ_WGS84, lambert, [geo[i]])[0]
    const [lonRetour, latRetour] = cs2cs(lambert, PROJ_WGS84, [[x, y]])[0]
    const fuseau = Math.floor((lon + 180) / 6) + 1
    const utm = `+proj=utm +zone=${fuseau} +datum=WGS84 +units=m +no_defs`
    const [est, nord] = cs2cs(PROJ_WGS84, utm, [geo[i]])[0]
    const [lonUtm, latUtm] = cs2cs(utm, PROJ_WGS84, [[est, nord]])[0]
    return {
      nom, lon, lat, zone, x, y, lonRetour, latRetour,
      merchichLon: merchich[i][0], merchichLat: merchich[i][1],
      merchichRetourLon: retourMerchich[i][0], merchichRetourLat: retourMerchich[i][1],
      utm: { fuseau, est, nord, lonRetour: lonUtm, latRetour: latUtm }
    }
  })
}
writeFileSync(new URL('../test/fixtures/cs2cs.json', import.meta.url), JSON.stringify(fixture, null, 2) + '\n')
console.log(`fixture écrite : ${fixture.points.length} points, PROJ ${proj}`)
