// Explicit regeneration with PROJ; the ordinary check does not run cs2cs.
import { writeFileSync } from 'node:fs'
import { cs2cs, versionProj, PROJ_WGS84, PROJ_LAMBERT, PROJ_MERCHICH } from './cs2cs.mjs'

// Synthetic points: six grid intersections per zone, then three pairs at the cutoffs.
const grids = [
  { zone: 1, longitudes: [-9, -6, -3], latitudes: [32, 35] },
  { zone: 2, longitudes: [-13, -9, -5], latitudes: [28, 30] },
  { zone: 3, longitudes: [-15, -12, -9], latitudes: [25, 27] },
  { zone: 4, longitudes: [-17, -15, -13], latitudes: [21, 23] }
]
const points = grids.flatMap(({ zone, longitudes, latitudes }) =>
  latitudes.flatMap(lat => longitudes.map(lon => [`Grid ${zone} (${lon}, ${lat})`, lon, lat, zone])))
for (const [zone, lon, lat, below] of [[1, -8, 31.5, 31.4999], [2, -12, 27.9, 27.8999], [3, -14, 24.3, 24.2999]]) {
  points.push([`Cutoff ${zone}/${zone + 1}`, lon, lat, zone],
    [`Below cutoff ${zone}/${zone + 1}`, lon, below, zone + 1])
}

const proj = versionProj()
const geo = points.map(([, lon, lat]) => [lon, lat])
const merchich = cs2cs(PROJ_WGS84, PROJ_MERCHICH, geo)
const merchichBack = cs2cs(PROJ_MERCHICH, PROJ_WGS84, merchich)
const fixture = {
  comment: 'Synthetic inputs defined in scripts/generate-fixture.mjs; references computed by cs2cs (PROJ). See bench/README.md.',
  proj,
  points: points.map(([name, lon, lat, zone], i) => {
    const lambert = PROJ_LAMBERT[zone]
    const [x, y] = cs2cs(PROJ_WGS84, lambert, [geo[i]])[0]
    const [lonBack, latBack] = cs2cs(lambert, PROJ_WGS84, [[x, y]])[0]
    const utmZone = Math.floor((lon + 180) / 6) + 1
    const utm = `+proj=utm +zone=${utmZone} +datum=WGS84 +units=m +no_defs`
    const [easting, northing] = cs2cs(PROJ_WGS84, utm, [geo[i]])[0]
    const [lonUtm, latUtm] = cs2cs(utm, PROJ_WGS84, [[easting, northing]])[0]
    return {
      name, lon, lat, zone, x, y, lonBack, latBack,
      merchichLon: merchich[i][0], merchichLat: merchich[i][1],
      merchichBackLon: merchichBack[i][0], merchichBackLat: merchichBack[i][1],
      utm: { zone: utmZone, easting, northing, lonBack: lonUtm, latBack: latUtm }
    }
  })
}
writeFileSync(new URL('../test/fixtures/cs2cs.json', import.meta.url), JSON.stringify(fixture, null, 2) + '\n')
console.log(`fixture written: ${fixture.points.length} points, PROJ ${proj}`)
