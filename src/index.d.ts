/** Morocco Lambert zone number (I–IV). */
export type ZoneLambert = 1 | 2 | 3 | 4

/** Supported projected Merchich CRS codes. EPSG:26193 is not supported. */
export type CodeLambert = `EPSG:${26191 | 26192 | 26194 | 26195}`

/**
 * Zone number, Roman numeral (case-insensitive), EPSG number or string such as `'EPSG:26191'`.
 * Dynamic numbers and strings are validated at runtime. `'auto'` is not a valid API identifier.
 */
export type IdentifiantZone = ZoneLambert | 'I' | 'II' | 'III' | 'IV' | 26191 | 26192 | 26194 | 26195 | CodeLambert | (string & {}) | (number & {})

/** Supported northern WGS 84 UTM zones; not Lambert zone numbers. */
export type FuseauUtm = 28 | 29 | 30
/** EPSG codes for WGS 84 UTM 28N–30N. */
export type CodeUtm = `EPSG:326${FuseauUtm}`

/** Machine-readable errors: invalid input, outside coverage, unknown zone, or invalid DMS. */
export type CodeErreur = 'ENTREE_INVALIDE' | 'HORS_MAROC' | 'ZONE_INCONNUE' | 'DMS_INVALIDE'

/** Input or coverage error. Use `code`, not the French message, for programmatic handling. */
export class ErreurGeodesie extends Error {
  readonly name: 'ErreurGeodesie'
  readonly code: CodeErreur
  constructor(code: CodeErreur, message: string)
}

/** Lambert zone definition on the Merchich datum. */
export interface DefinitionZone {
  readonly zone: ZoneLambert
  readonly code: CodeLambert
  readonly nom: string
  /** Latitude of origin and the single standard parallel, in decimal degrees. */
  readonly latOrigine: number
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
export interface Emprise {
  readonly lonMin: number
  readonly lonMax: number
  readonly latMin: number
  readonly latMax: number
}

/** Transformation metadata; no measurement or guarantee of field accuracy. */
export interface Qualite {
  /** Nominal EPSG value in metres. Not applicable outside the published area. */
  precisionM: 7
  /** Always `false`, including within the published area. */
  precisionGarantie: false
  sourcePrecision: 'EPSG:1166'
  /** The WGS 84 position is outside the published EPSG:1166 bounds. */
  horsEmprise: boolean
  /** Human-readable warnings about extrapolation or atypical Lambert latitudes. */
  avertissements: string[]
}

/** Geographic coordinates in signed decimal degrees (west and south are negative). */
export interface PositionGeographique {
  lon: number
  lat: number
}

/** WGS 84 position with the source Lambert zone and transformation metadata. */
export interface ResultatWgs84 extends ResultatGeographique {
  zone: ZoneLambert
  code: CodeLambert
}

/** Merchich Lambert coordinates and the target zone. */
export interface ResultatLambert extends Qualite {
  /** Easting in metres. */
  x: number
  /** Northing in metres. */
  y: number
  zone: ZoneLambert
  code: CodeLambert
}

/** Geographic Merchich or WGS 84 position with transformation metadata. */
export interface ResultatGeographique extends PositionGeographique, Qualite {}

/** WGS 84 northern UTM coordinates. No datum transformation metadata is needed. */
export interface ResultatUtm {
  /** Easting in metres. */
  est: number
  /** Northing in metres. */
  nord: number
  fuseau: FuseauUtm
  hemisphere: 'N'
  code: CodeUtm
}

/** WGS 84 position with the source UTM zone. */
export interface ResultatDepuisUtm extends PositionGeographique {
  fuseau: FuseauUtm
  hemisphere: 'N'
  code: CodeUtm
}

/** Automatically selected Lambert zone and provenance of the latitude rule. */
export interface ChoixZoneLambert {
  zone: ZoneLambert
  code: CodeLambert
  nom: string
  source: string
}

/** The four frozen Lambert definitions, in zone order I–IV. */
export const ZONES: readonly [DefinitionZone, DefinitionZone, DefinitionZone, DefinitionZone]
/** Supported northern UTM zone numbers. */
export const ZONES_UTM: readonly [28, 29, 30]
/** PROJ-style geographic Merchich (Greenwich) definition. */
export const MERCHICH_GEOGRAPHIQUE: { readonly code: 'EPSG:4261'; readonly nom: 'Merchich'; readonly definition: string }
/** PROJ-style geographic WGS 84 definition. */
export const WGS84: '+proj=longlat +datum=WGS84 +no_defs'
/** Geocentric Merchich → WGS 84 translations in metres (EPSG:1166). */
export const TRANSLATION_MERCHICH_WGS84: { readonly dx: 31; readonly dy: 146; readonly dz: 47 }
/** Nominal transformation metadata, not field accuracy. */
export const PRECISION_EPSG_1166_M: 7
/** Nominal plausibility rectangle; coordinate validation allows a 0.05° margin. */
export const EMPRISE_MAROC: Emprise
/** Published bounds of the datum transformation; outside these it is extrapolated. */
export const EMPRISE_EPSG_1166: Emprise
/** Automatic latitude cutoffs in degrees north. The II/III cutoff is conventional. */
export const LIMITES_ZONES: { readonly nord1_2: 31.5; readonly nord2_3: 27.9; readonly nord3_4: 24.3 }

/**
 * Register the four Lambert zones, EPSG:4261 and UTM 28N–30N in a caller-supplied proj4 instance.
 * Mutates that instance's registry and returns the same instance. No proj4 package is required by this library.
 * @example
 * // Given your existing proj4 instance:
 * const xy = enregistrer(proj4)('EPSG:4326', 'EPSG:26191', [-6, 33.5]);
 */
export function enregistrer<T extends { defs(code: string, definition: string): unknown }>(proj4: T): T

/**
 * Look up a Lambert zone by number, Roman numeral or EPSG code.
 * @throws {ErreurGeodesie} `ZONE_INCONNUE` for an unsupported identifier.
 * @example
 * trouverZone('epsg:26192').nom; // 'Merchich / Sud Maroc'
 */
export function trouverZone(identifiant: IdentifiantZone): DefinitionZone

/**
 * Choose a Lambert zone by WGS 84 latitude using `LIMITES_ZONES`.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @throws {ErreurGeodesie} For invalid or out-of-bounds coordinates.
 * @example
 * zoneLambert(-6, 33.5).code; // 'EPSG:26191'
 */
export function zoneLambert(lon: number, lat: number): ChoixZoneLambert

/**
 * Convert Merchich Lambert to WGS 84 longitude and latitude in decimal degrees.
 * @param x Source easting in metres.
 * @param y Source northing in metres.
 * @param zone Known source Lambert zone; it cannot be inferred from x/y.
 * @throws {ErreurGeodesie} For invalid coordinates, unknown zone or an out-of-bounds result.
 * @example
 * const { lon, lat } = versWgs84(500000, 300000, 'EPSG:26191');
 */
export function versWgs84(x: number, y: number, zone: IdentifiantZone): ResultatWgs84

/**
 * Convert WGS 84 to Merchich Lambert easting and northing in metres.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @param zone Target Lambert zone; omit to choose by latitude.
 * @throws {ErreurGeodesie} For invalid or out-of-bounds coordinates, or an unknown zone.
 * @example
 * const { x, y, code } = depuisWgs84(-6, 33.5, 'I');
 */
export function depuisWgs84(lon: number, lat: number, zone?: IdentifiantZone): ResultatLambert

/**
 * Convert geographic Merchich (EPSG:4261) to WGS 84.
 * @param lon Merchich longitude from Greenwich in decimal degrees.
 * @param lat Merchich latitude in decimal degrees.
 * @throws {ErreurGeodesie} For invalid or out-of-bounds inputs.
 * @example
 * const gps = merchichVersWgs84(-5.4, 33.3);
 */
export function merchichVersWgs84(lon: number, lat: number): ResultatGeographique

/**
 * Convert WGS 84 to geographic Merchich (EPSG:4261), not to Lambert.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @throws {ErreurGeodesie} For invalid or out-of-bounds inputs.
 * @example
 * const merchich = wgs84VersMerchich(-6, 33.5);
 */
export function wgs84VersMerchich(lon: number, lat: number): ResultatGeographique

/**
 * Convert WGS 84 to northern WGS 84 UTM easting and northing in metres.
 * @param lon WGS 84 longitude in decimal degrees.
 * @param lat WGS 84 latitude in decimal degrees.
 * @param fuseau One of 28, 29, 30; omit to choose by longitude.
 * @throws {ErreurGeodesie} For invalid or out-of-bounds inputs, or an unsupported zone.
 * @example
 * versUtm(-6, 33.5).code; // 'EPSG:32630'
 */
export function versUtm(lon: number, lat: number, fuseau?: FuseauUtm): ResultatUtm

/**
 * Convert northern WGS 84 UTM to WGS 84 longitude and latitude in decimal degrees.
 * @param est Source easting in metres.
 * @param nord Source northing in metres.
 * @param fuseau Known source UTM zone, as a number (28, 29 or 30).
 * @throws {ErreurGeodesie} For invalid coordinates, unsupported zone or an out-of-bounds result.
 * @example
 * const u = versUtm(-6, 33.5);
 * const { lon, lat } = depuisUtm(u.est, u.nord, u.fuseau);
 */
export function depuisUtm(est: number, nord: number, fuseau: FuseauUtm): ResultatDepuisUtm

/** Seconds precision and hemisphere style for DMS formatting. */
export interface OptionsDms {
  /** Integer from 0 to 6. Defaults to 2. */
  decimales?: number
  /** Defaults to `true` for N/S/E/W; `false` uses a sign for negative values. */
  hemisphere?: boolean
}

/**
 * Format a signed decimal angle as DMS.
 * @param valeur Angle in decimal degrees, up to ±90 for latitude or ±180 for longitude.
 * @param axe Selects the allowed range and hemisphere letters.
 * @throws {ErreurGeodesie} `ENTREE_INVALIDE` for invalid arguments.
 * @example
 * formaterDms(-5.4, 'lon'); // 5°24'00.00"W
 */
export function formaterDms(valeur: number, axe: 'lat' | 'lon', options?: OptionsDms): string

/**
 * Format decimal degrees as a DMS pair, latitude first in the text.
 * @throws {ErreurGeodesie} `ENTREE_INVALIDE` for invalid angles or options.
 * @example
 * formaterPosition({ lon: -5.4, lat: 33.3 }); // 33°18'00.00"N 5°24'00.00"W
 */
export function formaterPosition(position: PositionGeographique, options?: OptionsDms): string

/**
 * Parse decimal or DMS text to a signed decimal angle. W or O means west.
 * @param texte A single angle. Do not combine a minus sign with a hemisphere letter.
 * @param axe Optional axis to validate hemisphere and range.
 * @throws {ErreurGeodesie} `DMS_INVALIDE` for unreadable or incompatible input.
 * @example
 * lireDms('5 24 0 W', 'lon'); // -5.4
 */
export function lireDms(texte: string, axe?: 'lat' | 'lon'): number
