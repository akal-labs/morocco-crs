import { GeodesyError, finiteNumber } from './errors.js'
import { ZONES } from './definitions.js'

/**
 * Plausibility extent: union of the EPSG extents of the four zones (Morocco and Western Sahara, onshore),
 * 20.71-35.97 °N and 17.16-1.01 °W. It is a rectangle, not a border: it also contains sea,
 * part of Algeria, Mauritania and the Canary Islands.
 */
export const MOROCCO_EXTENT = Object.freeze({ lonMin: -17.16, lonMax: -1.01, latMin: 20.71, latMax: 35.97 })
const TOLERANCE = 0.05

/** Published extent of the EPSG:1166 "Morocco - onshore" transformation: 27.66-35.97 °N, 13.24-1.01 °W. */
export const EPSG_1166_EXTENT = Object.freeze({ lonMin: -13.24, lonMax: -1.01, latMin: 27.66, latMax: 35.97 })

/**
 * Latitude cutoffs between zones, in degrees:
 * - zone I / II at 35 grads = 31.5 °N: "Morocco onshore north/south of 35 grads North (31°30'N)", EPSG (26191, 26192);
 * - zone III / IV at 27 grads = 24.3 °N: "Western Sahara onshore north/south of 27 grads (24°18'N)", EPSG (26194, 26195);
 * - zone II / III at 31 grads = 27.9 °N: DEDUCED, to be checked. The official zone spans (El Fettah, ANCFCC, FIG 2003:
 *   30.5-35.5 and 26.5-31.5 grads) overlap between 30.5 and 31.5 grads; 31 grads is the midpoint, as 35 and 27
 *   are for the other overlaps. No official text consulted gives this cutoff explicitly; EPSG places it
 *   at the 1975 political border (~27.67 °N) in the extents of 26192 and 26194.
 */
export const ZONE_BOUNDS = Object.freeze({ zone1_2: 31.5, zone2_3: 27.9, zone3_4: 24.3 })

/** Half latitude span of a zone around its origin: 2.5 grads = 2.25° (El Fettah, 2003). */
export const HALF_SPAN = 2.25

export const withinExtent = (extent, lon, lat, tolerance = 0) =>
  lon >= extent.lonMin - tolerance && lon <= extent.lonMax + tolerance &&
  lat >= extent.latMin - tolerance && lat <= extent.latMax + tolerance

export const assertWithinMorocco = (lon, lat) => {
  if (!withinExtent(MOROCCO_EXTENT, lon, lat, TOLERANCE)) {
    throw new GeodesyError(
      'OUTSIDE_MOROCCO',
      `Position outside Morocco: ${lat.toFixed(5)} °N, ${lon.toFixed(5)} °E is not within the extent ` +
        `${MOROCCO_EXTENT.latMin}-${MOROCCO_EXTENT.latMax} °N, ${MOROCCO_EXTENT.lonMin} to ${MOROCCO_EXTENT.lonMax} °E.`
    )
  }
}

/** Finds a zone by number (1-4 or 'I'-'IV'), code (26191) or 'EPSG:26191'. */
export const findZone = identifier => {
  const roman = { I: 1, II: 2, III: 3, IV: 4 }
  let key = identifier
  if (typeof key === 'string') {
    const t = key.trim().toUpperCase().replace(/^EPSG:/, '')
    key = t in roman ? roman[t] : Number(t)
  }
  const zone = ZONES.find(z => z.zone === key || Number(z.code.slice(5)) === key)
  if (!zone) {
    throw new GeodesyError(
      'UNKNOWN_ZONE',
      `Unknown Lambert zone: ${String(identifier)}. Accepted values: 1 to 4, I to IV, 26191, 26192, 26194, 26195 (EPSG:26193 is deprecated and not supported).`
    )
  }
  return zone
}

/**
 * Lambert zone to use for a WGS 84 position (chosen by latitude, see ZONE_BOUNDS).
 * @returns {{zone:number, code:string, name:string, source:string}}
 */
export const lambertZone = (lon, lat) => {
  finiteNumber(lon, 'lon')
  finiteNumber(lat, 'lat')
  assertWithinMorocco(lon, lat)
  const number = lat >= ZONE_BOUNDS.zone1_2 ? 1 : lat >= ZONE_BOUNDS.zone2_3 ? 2 : lat >= ZONE_BOUNDS.zone3_4 ? 3 : 4
  const z = ZONES[number - 1]
  return {
    zone: z.zone,
    code: z.code,
    name: z.name,
    source: 'Cutoffs 31.5 °N and 24.3 °N: EPSG; cutoff 27.9 °N: deduced from ANCFCC zone spans, to be checked.'
  }
}
