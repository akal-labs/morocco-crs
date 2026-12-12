/*
 * Proj4-style definitions for Morocco. Parameters re-read with `projinfo EPSG:2619x` (PROJ 8.2.1, EPSG database)
 * and compared with frozen PROJ outputs: see bench/README.md. Clarke 1880 (IGN) ellipsoid: a = 6378249.2 m,
 * 1/f = 293.466021293627 (EPSG:7011). Common prime meridian: 6 grads west of Greenwich = -5.4°.
 */

/** Geocentric Merchich -> WGS 84 translation of the EPSG:1166 transformation (metres). */
export const MERCHICH_WGS84_SHIFT = Object.freeze({ dx: 31, dy: 146, dz: 47 })
/** Nominal value from the EPSG registry, not a measurement or a guarantee of the library. */
export const EPSG_1166_ACCURACY_M = 7

export const MERCHICH_ELLIPSOID = Object.freeze({ a: 6378249.2, rf: 293.4660212936269 })
export const LAMBERT_MERIDIAN = -5.4
const ELLIPSOID = `+a=${MERCHICH_ELLIPSOID.a} +rf=${MERCHICH_ELLIPSOID.rf}`
const { dx, dy, dz } = MERCHICH_WGS84_SHIFT
const DATUM = `+towgs84=${dx},${dy},${dz},0,0,0,0`

/** Geographic Merchich (EPSG:4261), same ellipsoid and same translation as the four zones. */
export const MERCHICH_GEOGRAPHIC = Object.freeze({
  code: 'EPSG:4261',
  name: 'Merchich',
  definition: `+proj=longlat ${ELLIPSOID} ${DATUM} +no_defs`
})

export const WGS84 = '+proj=longlat +datum=WGS84 +no_defs'

const lambert = (zone, code, name, lat0, k0, x0, y0) =>
  Object.freeze({
    zone,
    code,
    name,
    latOrigin: lat0,
    k0,
    x0,
    y0,
    definition: `+proj=lcc +lat_1=${lat0} +lat_0=${lat0} +lon_0=${LAMBERT_MERIDIAN} +k_0=${k0} +x_0=${x0} +y_0=${y0} ${ELLIPSOID} ${DATUM} +units=m +no_defs`
  })

/** The four Lambert conformal conic (1 parallel) zones of Morocco. `latOrigin` = 37, 33, 29, 25 grads. */
export const ZONES = Object.freeze([
  lambert(1, 'EPSG:26191', 'Merchich / Nord Maroc', 33.3, 0.999625769, 500000, 300000),
  lambert(2, 'EPSG:26192', 'Merchich / Sud Maroc', 29.7, 0.999615596, 500000, 300000),
  lambert(3, 'EPSG:26194', 'Merchich / Sahara Nord', 26.1, 0.999616304, 1200000, 400000),
  lambert(4, 'EPSG:26195', 'Merchich / Sahara Sud', 22.5, 0.999616437, 1500000, 400000)
])

/** WGS 84 UTM zones covering Morocco: 28 (18°W-12°W), 29 (12°W-6°W) and 30 (6°W-0°). */
export const UTM_ZONES = Object.freeze([28, 29, 30])

export const utmDefinition = zone => `+proj=utm +zone=${zone} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`

/**
 * Registers the four zones, Merchich (EPSG:4261) and UTM 28N-30N under their EPSG codes
 * in the supplied proj4 instance. Note: proj4.defs is global to the instance.
 * @template {{ defs(code: string, definition: string): unknown }} T
 * @param {T} proj4
 */
export const register = proj4 => {
  for (const z of ZONES) proj4.defs(z.code, z.definition)
  proj4.defs(MERCHICH_GEOGRAPHIC.code, MERCHICH_GEOGRAPHIC.definition)
  for (const z of UTM_ZONES) proj4.defs(`EPSG:${32600 + z}`, utmDefinition(z))
  return proj4
}
