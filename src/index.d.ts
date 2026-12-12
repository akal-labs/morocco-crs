import type proj4 from 'proj4'

export type ZoneLambert = 1 | 2 | 3 | 4
/** 1-4, 'I'-'IV', 26191 | 26192 | 26194 | 26195 ou 'EPSG:26191'... */
export type IdentifiantZone = ZoneLambert | 'I' | 'II' | 'III' | 'IV' | 26191 | 26192 | 26194 | 26195 | `EPSG:${26191 | 26192 | 26194 | 26195}` | (string & {}) | (number & {})
export type CodeErreur = 'ENTREE_INVALIDE' | 'HORS_MAROC' | 'ZONE_INCONNUE' | 'DMS_INVALIDE'

export class ErreurGeodesie extends Error {
  readonly name: 'ErreurGeodesie'
  readonly code: CodeErreur
  constructor(code: CodeErreur, message: string)
}

export interface DefinitionZone {
  readonly zone: ZoneLambert
  readonly code: 'EPSG:26191' | 'EPSG:26192' | 'EPSG:26194' | 'EPSG:26195'
  readonly nom: string
  /** Latitude d'origine et du parallèle automécoïque, en degrés (37, 33, 29, 25 grades). */
  readonly latOrigine: number
  readonly k0: number
  readonly x0: number
  readonly y0: number
  /** Chaîne proj4 complète, translation EPSG:1166 comprise. */
  readonly definition: string
}

export interface Emprise { readonly lonMin: number; readonly lonMax: number; readonly latMin: number; readonly latMax: number }

/** Métadonnées du passage Merchich <-> WGS 84 ; aucune précision terrain n'est mesurée. */
export interface Qualite {
  /** Valeur nominale EPSG:1166 en mètres ; non applicable hors emprise. */
  precisionM: 7
  /** Toujours `false` : la bibliothèque ne garantit pas la précision sur le terrain. */
  precisionGarantie: false
  sourcePrecision: 'EPSG:1166'
  horsEmprise: boolean
  avertissements: string[]
}

export interface ResultatWgs84 extends Qualite { lon: number; lat: number; zone: ZoneLambert; code: DefinitionZone['code'] }
export interface ResultatLambert extends Qualite { x: number; y: number; zone: ZoneLambert; code: DefinitionZone['code'] }
export interface ResultatGeographique extends Qualite { lon: number; lat: number }
export interface ResultatUtm { est: number; nord: number; fuseau: 28 | 29 | 30; hemisphere: 'N'; code: string }
export interface ResultatDepuisUtm { lon: number; lat: number; fuseau: 28 | 29 | 30; hemisphere: 'N'; code: string }

export const ZONES: readonly DefinitionZone[]
export const ZONES_UTM: readonly [28, 29, 30]
export const MERCHICH_GEOGRAPHIQUE: { readonly code: 'EPSG:4261'; readonly nom: string; readonly definition: string }
export const WGS84: string
export const TRANSLATION_MERCHICH_WGS84: { readonly dx: 31; readonly dy: 146; readonly dz: 47 }
export const PRECISION_EPSG_1166_M: 7
export const EMPRISE_MAROC: Emprise
export const EMPRISE_EPSG_1166: Emprise
export const LIMITES_ZONES: { readonly nord1_2: 31.5; readonly nord2_3: 27.9; readonly nord3_4: 24.3 }

/** Enregistre les quatre zones, EPSG:4261 et les UTM 28N-30N dans l'instance proj4 fournie. */
export function enregistrer<T extends typeof proj4>(proj4: T): T

export function trouverZone(identifiant: IdentifiantZone): DefinitionZone
export function zoneLambert(lon: number, lat: number): { zone: ZoneLambert; code: DefinitionZone['code']; nom: string; source: string }

export function versWgs84(x: number, y: number, zone: IdentifiantZone): ResultatWgs84
export function depuisWgs84(lon: number, lat: number, zone?: IdentifiantZone): ResultatLambert
export function merchichVersWgs84(lon: number, lat: number): ResultatGeographique
export function wgs84VersMerchich(lon: number, lat: number): ResultatGeographique
export function versUtm(lon: number, lat: number, fuseau?: 28 | 29 | 30): ResultatUtm
export function depuisUtm(est: number, nord: number, fuseau: 28 | 29 | 30): ResultatDepuisUtm

export interface OptionsDms { decimales?: number; hemisphere?: boolean }
export function formaterDms(valeur: number, axe: 'lat' | 'lon', options?: OptionsDms): string
export function formaterPosition(position: { lon: number; lat: number }, options?: OptionsDms): string
export function lireDms(texte: string, axe?: 'lat' | 'lon'): number
