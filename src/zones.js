import { ErreurGeodesie, nombreFini } from './erreurs.js'
import { ZONES } from './definitions.js'

/**
 * Emprise de vraisemblance : union des emprises EPSG des quatre zones (Maroc et Sahara occidental, terre),
 * 20,71-35,97 °N et 17,16-1,01 °O. C'est un rectangle, pas une frontière : il contient aussi de la mer,
 * une partie de l'Algérie, de la Mauritanie et des îles Canaries.
 */
export const EMPRISE_MAROC = Object.freeze({ lonMin: -17.16, lonMax: -1.01, latMin: 20.71, latMax: 35.97 })
const TOLERANCE = 0.05

/** Emprise publiée de la transformation EPSG:1166 « Morocco - onshore » : 27,66-35,97 °N, 13,24-1,01 °O. */
export const EMPRISE_EPSG_1166 = Object.freeze({ lonMin: -13.24, lonMax: -1.01, latMin: 27.66, latMax: 35.97 })

/**
 * Limites de latitude entre zones, en degrés :
 * - zone I / II à 35 grades = 31,5 °N : « Morocco onshore north/south of 35 grads North (31°30'N) », EPSG (26191, 26192) ;
 * - zone III / IV à 27 grades = 24,3 °N : « Western Sahara onshore north/south of 27 grads (24°18'N) », EPSG (26194, 26195) ;
 * - zone II / III à 31 grades = 27,9 °N : DÉDUIT, à vérifier. Les amplitudes officielles des zones (El Fettah, ANCFCC, FIG 2003 :
 *   30,5-35,5 et 26,5-31,5 grades) se recouvrent entre 30,5 et 31,5 grades ; 31 grades en est le milieu, comme 35 et 27
 *   pour les autres recouvrements. Aucun texte officiel consulté ne donne cette limite explicitement ; EPSG la place
 *   à la frontière politique de 1975 (~27,67 °N) dans les emprises de 26192 et 26194.
 */
export const LIMITES_ZONES = Object.freeze({ nord1_2: 31.5, nord2_3: 27.9, nord3_4: 24.3 })

/** Demi-amplitude en latitude d'une zone autour de son origine : 2,5 grades = 2,25° (El Fettah, 2003). */
export const DEMI_AMPLITUDE = 2.25

export const dansEmprise = (emprise, lon, lat, tolerance = 0) =>
  lon >= emprise.lonMin - tolerance && lon <= emprise.lonMax + tolerance &&
  lat >= emprise.latMin - tolerance && lat <= emprise.latMax + tolerance

export const verifierEmpriseMaroc = (lon, lat) => {
  if (!dansEmprise(EMPRISE_MAROC, lon, lat, TOLERANCE)) {
    throw new ErreurGeodesie(
      'HORS_MAROC',
      `Position hors du Maroc : ${lat.toFixed(5)} °N, ${lon.toFixed(5)} °E n'est pas dans l'emprise ` +
        `${EMPRISE_MAROC.latMin}-${EMPRISE_MAROC.latMax} °N, ${EMPRISE_MAROC.lonMin} à ${EMPRISE_MAROC.lonMax} °E.`
    )
  }
}

/** Retrouve une zone par numéro (1-4 ou 'I'-'IV'), code (26191) ou 'EPSG:26191'. */
export const trouverZone = identifiant => {
  const romain = { I: 1, II: 2, III: 3, IV: 4 }
  let cle = identifiant
  if (typeof cle === 'string') {
    const t = cle.trim().toUpperCase().replace(/^EPSG:/, '')
    cle = t in romain ? romain[t] : Number(t)
  }
  const zone = ZONES.find(z => z.zone === cle || Number(z.code.slice(5)) === cle)
  if (!zone) {
    throw new ErreurGeodesie(
      'ZONE_INCONNUE',
      `Zone Lambert inconnue : ${String(identifiant)}. Valeurs admises : 1 à 4, I à IV, 26191, 26192, 26194, 26195 (EPSG:26193 est obsolète et non pris en charge).`
    )
  }
  return zone
}

/**
 * Zone Lambert à utiliser pour une position WGS 84 (choix par latitude, voir LIMITES_ZONES).
 * @returns {{zone:number, code:string, nom:string, source:string}}
 */
export const zoneLambert = (lon, lat) => {
  nombreFini(lon, 'lon')
  nombreFini(lat, 'lat')
  verifierEmpriseMaroc(lon, lat)
  const numero = lat >= LIMITES_ZONES.nord1_2 ? 1 : lat >= LIMITES_ZONES.nord2_3 ? 2 : lat >= LIMITES_ZONES.nord3_4 ? 3 : 4
  const z = ZONES[numero - 1]
  return {
    zone: z.zone,
    code: z.code,
    nom: z.nom,
    source: 'Limites 31,5 °N et 24,3 °N : EPSG ; limite 27,9 °N : déduite des amplitudes ANCFCC, à vérifier.'
  }
}
