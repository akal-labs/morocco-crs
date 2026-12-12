import { GeodesyError, finiteNumber } from './errors.js'
import { ZONES, EPSG_1166_ACCURACY_M, UTM_ZONES } from './definitions.js'
import {
  datumToWgs84, datumToMerchich, projectLambert, unprojectLambert, projectUtm, unprojectUtm
} from './projections.js'
import {
  EPSG_1166_EXTENT, HALF_SPAN, withinExtent, assertWithinMorocco, findZone, lambertZone
} from './zones.js'

const SOURCE = 'EPSG:1166'

/** EPSG warnings and metadata for a WGS 84 position (lon, lat) and the optional zone. */
const quality = (lon, lat, zone) => {
  const warnings = []
  const outsideExtent = !withinExtent(EPSG_1166_EXTENT, lon, lat)
  if (outsideExtent) {
    const sahara = zone && zone.zone >= 3
    warnings.push(
      `Outside the published extent of EPSG:1166 (27.66-35.97 °N, 13.24-1.01 °W)${sahara ? `: zone ${zone.zone === 3 ? 'III' : 'IV'} (Sahara)` : ''}. ` +
        'The translation is extrapolated; do not use the nominal EPSG value outside its extent.'
    )
  }
  if (zone && Math.abs(lat - zone.latOrigin) > HALF_SPAN) {
    warnings.push(
      `Latitude ${lat.toFixed(4)} °N is outside the normal range of zone ${zone.code} ` +
        `(${(zone.latOrigin - HALF_SPAN).toFixed(2)}-${(zone.latOrigin + HALF_SPAN).toFixed(2)} °N): stronger distortion.`
    )
  }
  return { accuracyM: EPSG_1166_ACCURACY_M, accuracyGuaranteed: false, accuracySource: SOURCE, outsideExtent, warnings }
}

const assertFiniteGeographic = (lon, lat) => {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new GeodesyError('OUTSIDE_MOROCCO', 'The given coordinates do not match any valid position in Morocco for this zone.')
  }
}

/**
 * Merchich Lambert (x, y in metres) to WGS 84.
 * @param {number} x Easting (X), metres
 * @param {number} y Northing (Y), metres
 * @param {number|string} zone 1-4, 'I'-'IV', 26191, 26192, 26194, 26195 or 'EPSG:26191'
 */
export const toWgs84 = (x, y, zone) => {
  finiteNumber(x, 'x')
  finiteNumber(y, 'y')
  const z = findZone(zone)
  const [lon, lat] = datumToWgs84(...unprojectLambert(x, y, z))
  assertFiniteGeographic(lon, lat)
  assertWithinMorocco(lon, lat)
  return { lon, lat, zone: z.zone, code: z.code, ...quality(lon, lat, z) }
}

/**
 * WGS 84 to Merchich Lambert. Without `zone`, the zone is chosen by `lambertZone`.
 */
export const fromWgs84 = (lon, lat, zone) => {
  finiteNumber(lon, 'lon')
  finiteNumber(lat, 'lat')
  assertWithinMorocco(lon, lat)
  const z = zone === undefined ? ZONES[lambertZone(lon, lat).zone - 1] : findZone(zone)
  const [lonM, latM] = datumToMerchich(lon, lat)
  const [x, y] = projectLambert(lonM, latM, z)
  return { x, y, zone: z.zone, code: z.code, ...quality(lon, lat, z) }
}

/** Merchich latitude and longitude (EPSG:4261, Greenwich) to WGS 84. */
export const merchichToWgs84 = (lon, lat) => {
  finiteNumber(lon, 'lon')
  finiteNumber(lat, 'lat')
  assertWithinMorocco(lon, lat)
  const [lonW, latW] = datumToWgs84(lon, lat)
  return { lon: lonW, lat: latW, ...quality(lonW, latW, null) }
}

/** WGS 84 to Merchich latitude and longitude. */
export const wgs84ToMerchich = (lon, lat) => {
  finiteNumber(lon, 'lon')
  finiteNumber(lat, 'lat')
  assertWithinMorocco(lon, lat)
  const [lonM, latM] = datumToMerchich(lon, lat)
  return { lon: lonM, lat: latM, ...quality(lon, lat, null) }
}

const utmZoneFor = lon => Math.floor((lon + 180) / 6) + 1

const checkedUtmZone = zone => {
  if (!UTM_ZONES.includes(zone)) {
    throw new GeodesyError('UNKNOWN_ZONE', `UTM zone ${String(zone)} is outside Morocco: accepted zones are 28, 29, 30.`)
  }
  return zone
}

/** WGS 84 to WGS 84 UTM (northern hemisphere, zones 28 to 30). No datum transformation: no transformation accuracy. */
export const toUtm = (lon, lat, zone) => {
  finiteNumber(lon, 'lon')
  finiteNumber(lat, 'lat')
  assertWithinMorocco(lon, lat)
  const f = zone === undefined ? utmZoneFor(lon) : zone
  checkedUtmZone(f)
  const [easting, northing] = projectUtm(lon, lat, f)
  return { easting, northing, zone: f, hemisphere: 'N', code: `EPSG:${32600 + f}` }
}

/** WGS 84 UTM (zones 28 to 30, northern hemisphere) to WGS 84. */
export const fromUtm = (easting, northing, zone) => {
  finiteNumber(easting, 'easting')
  finiteNumber(northing, 'northing')
  checkedUtmZone(zone)
  const [lon, lat] = unprojectUtm(easting, northing, zone)
  assertFiniteGeographic(lon, lat)
  assertWithinMorocco(lon, lat)
  return { lon, lat, zone, hemisphere: 'N', code: `EPSG:${32600 + zone}` }
}
