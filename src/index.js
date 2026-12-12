export { ErreurGeodesie } from './erreurs.js'
export {
  ZONES, ZONES_UTM, MERCHICH_GEOGRAPHIQUE, WGS84, TRANSLATION_MERCHICH_WGS84, PRECISION_EPSG_1166_M, enregistrer
} from './definitions.js'
export { EMPRISE_MAROC, EMPRISE_EPSG_1166, LIMITES_ZONES, zoneLambert, trouverZone } from './zones.js'
export { versWgs84, depuisWgs84, merchichVersWgs84, wgs84VersMerchich, versUtm, depuisUtm } from './conversion.js'
export { formaterDms, formaterPosition, lireDms } from './dms.js'
