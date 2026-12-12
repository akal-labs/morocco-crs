import proj4 from 'proj4'
import { ErreurGeodesie, nombreFini } from './erreurs.js'
import { ZONES, WGS84, MERCHICH_GEOGRAPHIQUE, PRECISION_EPSG_1166_M, ZONES_UTM, definitionUtm } from './definitions.js'
import {
  EMPRISE_EPSG_1166, DEMI_AMPLITUDE, dansEmprise, verifierEmpriseMaroc, trouverZone, zoneLambert
} from './zones.js'

const SOURCE = 'EPSG:1166'

/** Avertissements et métadonnées EPSG, d'après la position WGS 84 (lon, lat) et la zone éventuelle. */
const qualite = (lon, lat, zone) => {
  const avertissements = []
  const horsEmprise = !dansEmprise(EMPRISE_EPSG_1166, lon, lat)
  if (horsEmprise) {
    const sahara = zone && zone.zone >= 3
    avertissements.push(
      `Hors de l'emprise publiée d'EPSG:1166 (27,66-35,97 °N, 13,24-1,01 °O)${sahara ? ` : zone ${zone.zone === 3 ? 'III' : 'IV'} (Sahara)` : ''}. ` +
        'La translation est extrapolée ; ne pas utiliser la valeur nominale EPSG hors de son emprise.'
    )
  }
  if (zone && Math.abs(lat - zone.latOrigine) > DEMI_AMPLITUDE) {
    avertissements.push(
      `Latitude ${lat.toFixed(4)} °N hors de la plage normale de la zone ${zone.code} ` +
        `(${(zone.latOrigine - DEMI_AMPLITUDE).toFixed(2)}-${(zone.latOrigine + DEMI_AMPLITUDE).toFixed(2)} °N) : distorsion plus forte.`
    )
  }
  return { precisionM: PRECISION_EPSG_1166_M, precisionGarantie: false, sourcePrecision: SOURCE, horsEmprise, avertissements }
}

const geographiqueFini = (lon, lat) => {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new ErreurGeodesie('HORS_MAROC', 'Les coordonnées données ne correspondent à aucune position valide du Maroc pour cette zone.')
  }
}

/**
 * Lambert Merchich (x, y en mètres) vers WGS 84.
 * @param {number} x Est (X), mètres
 * @param {number} y Nord (Y), mètres
 * @param {number|string} zone 1-4, 'I'-'IV', 26191, 26192, 26194, 26195 ou 'EPSG:26191'
 */
export const versWgs84 = (x, y, zone) => {
  nombreFini(x, 'x')
  nombreFini(y, 'y')
  const z = trouverZone(zone)
  const [lon, lat] = proj4(z.definition, WGS84).forward([x, y])
  geographiqueFini(lon, lat)
  verifierEmpriseMaroc(lon, lat)
  return { lon, lat, zone: z.zone, code: z.code, ...qualite(lon, lat, z) }
}

/**
 * WGS 84 vers Lambert Merchich. Sans `zone`, la zone est choisie par `zoneLambert`.
 */
export const depuisWgs84 = (lon, lat, zone) => {
  nombreFini(lon, 'lon')
  nombreFini(lat, 'lat')
  verifierEmpriseMaroc(lon, lat)
  const z = zone === undefined ? ZONES[zoneLambert(lon, lat).zone - 1] : trouverZone(zone)
  const [x, y] = proj4(WGS84, z.definition).forward([lon, lat])
  return { x, y, zone: z.zone, code: z.code, ...qualite(lon, lat, z) }
}

/** Latitude et longitude Merchich (EPSG:4261, Greenwich) vers WGS 84. */
export const merchichVersWgs84 = (lon, lat) => {
  nombreFini(lon, 'lon')
  nombreFini(lat, 'lat')
  verifierEmpriseMaroc(lon, lat)
  const [lonW, latW] = proj4(MERCHICH_GEOGRAPHIQUE.definition, WGS84).forward([lon, lat])
  return { lon: lonW, lat: latW, ...qualite(lonW, latW, null) }
}

/** WGS 84 vers latitude et longitude Merchich. */
export const wgs84VersMerchich = (lon, lat) => {
  nombreFini(lon, 'lon')
  nombreFini(lat, 'lat')
  verifierEmpriseMaroc(lon, lat)
  const [lonM, latM] = proj4(WGS84, MERCHICH_GEOGRAPHIQUE.definition).forward([lon, lat])
  return { lon: lonM, lat: latM, ...qualite(lon, lat, null) }
}

const fuseauUtm = lon => Math.floor((lon + 180) / 6) + 1

const fuseauVerifie = fuseau => {
  if (!ZONES_UTM.includes(fuseau)) {
    throw new ErreurGeodesie('ZONE_INCONNUE', `Fuseau UTM ${String(fuseau)} hors du Maroc : fuseaux admis 28, 29, 30.`)
  }
  return fuseau
}

/** WGS 84 vers UTM WGS 84 (hémisphère nord, fuseaux 28 à 30). Aucune transformation de datum : pas de précision de passage. */
export const versUtm = (lon, lat, fuseau) => {
  nombreFini(lon, 'lon')
  nombreFini(lat, 'lat')
  verifierEmpriseMaroc(lon, lat)
  const f = fuseau === undefined ? fuseauUtm(lon) : fuseau
  fuseauVerifie(f)
  const [est, nord] = proj4(WGS84, definitionUtm(f)).forward([lon, lat])
  return { est, nord, fuseau: f, hemisphere: 'N', code: `EPSG:${32600 + f}` }
}

/** UTM WGS 84 (fuseaux 28 à 30, hémisphère nord) vers WGS 84. */
export const depuisUtm = (est, nord, fuseau) => {
  nombreFini(est, 'est')
  nombreFini(nord, 'nord')
  fuseauVerifie(fuseau)
  const [lon, lat] = proj4(definitionUtm(fuseau), WGS84).forward([est, nord])
  geographiqueFini(lon, lat)
  verifierEmpriseMaroc(lon, lat)
  return { lon, lat, fuseau, hemisphere: 'N', code: `EPSG:${32600 + fuseau}` }
}
