/** Morocco Lambert zone number (I–IV). */
export type LambertZone = 1 | 2 | 3 | 4

/** Supported projected Merchich CRS codes. EPSG:26193 is not supported. */
export type LambertCode = `EPSG:${26191 | 26192 | 26194 | 26195}`

/**
 * Zone number, Roman numeral (case-insensitive), EPSG number or string such as `'EPSG:26191'`.
 * Dynamic numbers and strings are validated at runtime. `'auto'` is not a valid API identifier.
 */
export type ZoneIdentifier = LambertZone | 'I' | 'II' | 'III' | 'IV' | 26191 | 26192 | 26194 | 26195 | LambertCode | (string & {}) | (number & {})

/** Supported northern WGS 84 UTM zones; not Lambert zone numbers. */
export type UtmZone = 28 | 29 | 30
/** EPSG codes for WGS 84 UTM 28N–30N. */
export type UtmCode = `EPSG:326${UtmZone}`

/** Machine-readable errors: invalid input, outside coverage, unknown zone, or invalid DMS. */
export type ErrorCode = 'INVALID_INPUT' | 'OUTSIDE_MOROCCO' | 'UNKNOWN_ZONE' | 'INVALID_DMS'

/** Input or coverage error. Use `code`, not the message text, for programmatic handling. */
export class GeodesyError extends Error {
  readonly name: 'GeodesyError'
  readonly code: ErrorCode
  constructor(code: ErrorCode, message: string)
}

/** Lambert zone definition on the Merchich datum. */
export interface ZoneDefinition {
  readonly zone: LambertZone
  readonly code: LambertCode
  readonly name: string
  /** Latitude of origin and the single standard parallel, in decimal degrees. */
  readonly latOrigin: number
  /** Unitless scale factor at the latitude of origin. */
  readonly k0: number
  /** False easting, in metres. */
  readonly x0: number
  /** False northing, in metres. */
  readonly y0: number
  /** PROJ-style definition, including the EPSG:1166 translation. */
  readonly definition: string
}

/** Rectangular geographic bounds in signed decimal degrees, not a territorial boundary. */
export interface Extent {
  readonly lonMin: number
  readonly lonMax: number
  readonly latMin: number
  readonly latMax: number
}

/** Transformation metadata; no measurement or guarantee of field accuracy. */
export interface Quality {
  /** Nominal EPSG value in metres. Not applicable outside the published area. */
  accuracyM: 7
  /** Always `false`, including within the published area. */
  accuracyGuaranteed: false
  accuracySource: 'EPSG:1166'
  /** The WGS 84 position is outside the published EPSG:1166 bounds. */
  outsideExtent: boolean
  /** Human-readable warnings about extrapolation or atypical Lambert latitudes. */
  warnings: string[]
}

/** Geographic coordinates in signed decimal degrees (west and south are negative). */
export interface GeographicPosition {
  lon: number
  lat: number
}

/** WGS 84 position with the source Lambert zone and transformation metadata. */
export interface Wgs84Result extends GeographicResult {
  zone: LambertZone
  code: LambertCode
}

/** Merchich Lambert coordinates and the target zone. */
export interface LambertResult extends Quality {
  /** Easting in metres. */
  x: number
  /** Northing in metres. */
  y: number
  zone: LambertZone
  code: LambertCode
}

/** Geographic Merchich or WGS 84 position with transformation metadata. */
export interface GeographicResult extends GeographicPosition, Quality {}

/** WGS 84 northern UTM coordinates. No datum transformation metadata is needed. */
export interface UtmResult {
  /** Easting in metres. */
  easting: number
  /** Northing in metres. */
  northing: number
  zone: UtmZone
  hemisphere: 'N'
  code: UtmCode
}

/** WGS 84 position with the source UTM zone. */
export interface FromUtmResult extends GeographicPosition {
  zone: UtmZone
  hemisphere: 'N'
  code: UtmCode
}

/** Automatically selected Lambert zone and provenance of the latitude rule. */
export interface ChoixLambertZone {
  zone: LambertZone
  code: LambertCode
  name: string
  source: string
}

/** The four frozen Lambert definitions, in zone order I–IV. */
export const ZONES: readonly [ZoneDefinition, ZoneDefinition, ZoneDefinition, ZoneDefinition]
/** Supported northern UTM zone numbers. */
export const UTM_ZONES: readonly [28, 29, 30]
/** PROJ-style geographic Merchich (Greenwich) definition. */
export const MERCHICH_GEOGRAPHIC: { readonly code: 'EPSG:4261'; readonly name: 'Merchich'; readonly definition: string }
/** PROJ-style geographic WGS 84 definition. */
export const WGS84: '+proj=longlat +datum=WGS84 +no_defs'
/** Geocentric Merchich → WGS 84 translations in metres (EPSG:1166). */
export const MERCHICH_WGS84_SHIFT: { readonly dx: 31; readonly dy: 146; readonly dz: 47 }
/** Nominal transformation metadata, not field accuracy. */
export const EPSG_1166_ACCURACY_M: 7
/** Nominal plausibility rectangle; coordinate validation allows a 0.05° margin. */
export const MOROCCO_EXTENT: Extent
/** Published bounds of the datum transformation; outside these it is extrapolated. */
export const EPSG_1166_EXTENT: Extent
/** Automatic latitude cutoffs in degrees north. The II/III cutoff is conventional. */
export const ZONE_BOUNDS: { readonly zone1_2: 31.5; readonly zone2_3: 27.9; readonly zone3_4: 24.3 }

/**
 * Register the four Lambert zones, EPSG:4261 and UTM 28N–30N in a caller-supplied proj4 instance.
 * Mutates that instance's registry and returns the same instance. No proj4 package is required by this library.
 * @example
 * // Given your existing proj4 instance:
 * const xy = register(proj4)('EPSG:4326', 'EPSG:26191', [-6, 33.5]);
 */
export function register<T extends { defs(code: string, definition: string): unknown }>(proj4: T): T

/**
 * Look up a Lambert zone by number, Roman numeral or EPSG code.
 * @throws {GeodesyError} `UNKNOWN_ZONE` for an unsupported identifier.
 * @example
 * findZone('epsg:26192').name; // 'Merchich / Sud Maroc'
 */
export function findZone(identifier: ZoneIdentifier): ZoneDefinition

/**
 * Choose a Lambert zone by WGS 84 latitude using `ZONE_BOUNDS`.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @throws {GeodesyError} For invalid or out-of-bounds coordinates.
 * @example
 * lambertZone(-6, 33.5).code; // 'EPSG:26191'
 */
export function lambertZone(lon: number, lat: number): ChoixLambertZone

/**
 * Convert Merchich Lambert to WGS 84 longitude and latitude in decimal degrees.
 * @param x Source easting in metres.
 * @param y Source northing in metres.
 * @param zone Known source Lambert zone; it cannot be inferred from x/y.
 * @throws {GeodesyError} For invalid coordinates, unknown zone or an out-of-bounds result.
 * @example
 * const { lon, lat } = toWgs84(500000, 300000, 'EPSG:26191');
 */
export function toWgs84(x: number, y: number, zone: ZoneIdentifier): Wgs84Result

/**
 * Convert WGS 84 to Merchich Lambert easting and northing in metres.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @param zone Target Lambert zone; omit to choose by latitude.
 * @throws {GeodesyError} For invalid or out-of-bounds coordinates, or an unknown zone.
 * @example
 * const { x, y, code } = fromWgs84(-6, 33.5, 'I');
 */
export function fromWgs84(lon: number, lat: number, zone?: ZoneIdentifier): LambertResult

/**
 * Convert geographic Merchich (EPSG:4261) to WGS 84.
 * @param lon Merchich longitude from Greenwich in decimal degrees.
 * @param lat Merchich latitude in decimal degrees.
 * @throws {GeodesyError} For invalid or out-of-bounds inputs.
 * @example
 * const gps = merchichToWgs84(-5.4, 33.3);
 */
export function merchichToWgs84(lon: number, lat: number): GeographicResult

/**
 * Convert WGS 84 to geographic Merchich (EPSG:4261), not to Lambert.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @throws {GeodesyError} For invalid or out-of-bounds inputs.
 * @example
 * const merchich = wgs84ToMerchich(-6, 33.5);
 */
export function wgs84ToMerchich(lon: number, lat: number): GeographicResult

/**
 * Convert WGS 84 to northern WGS 84 UTM easting and northing in metres.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @param zone One of 28, 29, 30; omit to choose by longitude.
 * @throws {GeodesyError} For invalid or out-of-bounds inputs, or an unsupported zone.
 * @example
 * toUtm(-6, 33.5).code; // 'EPSG:32630'
 */
export function toUtm(lon: number, lat: number, zone?: UtmZone): UtmResult

/**
 * Convert northern WGS 84 UTM to WGS 84 longitude and latitude in decimal degrees.
 * @param easting Source easting in metres.
 * @param northing Source northing in metres.
 * @param zone Known source UTM zone, as a number (28, 29 or 30).
 * @throws {GeodesyError} For invalid coordinates, unsupported zone or an out-of-bounds result.
 * @example
 * const u = toUtm(-6, 33.5);
 * const { lon, lat } = fromUtm(u.easting, u.northing, u.zone);
 */
export function fromUtm(easting: number, northing: number, zone: UtmZone): FromUtmResult

/** Seconds precision and hemisphere style for DMS formatting. */
export interface DmsOptions {
  /** Integer from 0 to 6. Defaults to 2. */
  decimals?: number
  /** Defaults to `true` for N/S/E/W; `false` uses a sign for negative values. */
  hemisphere?: boolean
}

/**
 * Format a signed decimal angle as DMS.
 * @param value Angle in decimal degrees, up to ±90 for latitude or ±180 for longitude.
 * @param axis Selects the allowed range and hemisphere letters.
 * @throws {GeodesyError} `INVALID_INPUT` for invalid arguments.
 * @example
 * formatDms(-5.4, 'lon'); // 5°24'00.00"W
 */
export function formatDms(value: number, axis: 'lat' | 'lon', options?: DmsOptions): string

/**
 * Format decimal degrees as a DMS pair, latitude first in the text.
 * @throws {GeodesyError} `INVALID_INPUT` for invalid angles or options.
 * @example
 * formatPosition({ lon: -5.4, lat: 33.3 }); // 33°18'00.00"N 5°24'00.00"W
 */
export function formatPosition(position: GeographicPosition, options?: DmsOptions): string

/**
 * Parse decimal or DMS text to a signed decimal angle. W or O means west.
 * @param text A single angle. Do not combine a minus sign with a hemisphere letter.
 * @param axis Optional axis to validate hemisphere and range.
 * @throws {GeodesyError} `INVALID_DMS` for unreadable or incompatible input.
 * @example
 * parseDms('5 24 0 W', 'lon'); // -5.4
 */
export function parseDms(text: string, axis?: 'lat' | 'lon'): number
