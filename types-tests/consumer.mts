import {
  EMPRISE_EPSG_1166, EMPRISE_MAROC, ErreurGeodesie, LIMITES_ZONES,
  MERCHICH_GEOGRAPHIQUE, PRECISION_EPSG_1166_M, TRANSLATION_MERCHICH_WGS84,
  WGS84, ZONES, ZONES_UTM, depuisUtm, depuisWgs84, enregistrer, formaterDms,
  formaterPosition, lireDms, merchichVersWgs84, trouverZone, versUtm, versWgs84,
  wgs84VersMerchich, zoneLambert
} from '@akal-labs/morocco-crs'
import type { CodeErreur, CodeLambert, CodeUtm, FuseauUtm, IdentifiantZone, Qualite } from '@akal-labs/morocco-crs'

const lon = lireDms('5 24 0 W', 'lon')
const lat = lireDms('33 18 0 N', 'lat')
const zone: IdentifiantZone = trouverZone('ii').code
const lambert = depuisWgs84(lon, lat, zone)
const codeLambert: CodeLambert = zoneLambert(lon, lat).code
const gps = versWgs84(lambert.x, lambert.y, codeLambert)
const utm = versUtm(gps.lon, gps.lat, ZONES_UTM[2])
const codeUtm: CodeUtm = utm.code
const fuseau: FuseauUtm = utm.fuseau
const depuis = depuisUtm(utm.est, utm.nord, fuseau)
const merchich = wgs84VersMerchich(depuis.lon, depuis.lat)
const retour: Qualite = merchichVersWgs84(merchich.lon, merchich.lat)
const garantie: false = retour.precisionGarantie
const texte: string = formaterPosition(depuis, { decimales: 3 })
const dms: string = formaterDms(depuis.lon, 'lon', { hemisphere: false })
const erreur: CodeErreur = new ErreurGeodesie('HORS_MAROC', 'exemple').code

// A callable registrar retains its additional methods and call signatures.
const client = Object.assign((code: string) => code, {
  defs(_code: string, _definition: string) {}, version: 'example'
})
const conversion: string = enregistrer(client)('EPSG:26191')
const version: string = enregistrer(client).version

void [codeUtm, garantie, texte, dms, erreur, conversion, version, ZONES, WGS84, EMPRISE_MAROC,
  EMPRISE_EPSG_1166, LIMITES_ZONES, MERCHICH_GEOGRAPHIQUE, PRECISION_EPSG_1166_M, TRANSLATION_MERCHICH_WGS84]

// @ts-expect-error The source Lambert zone is required.
versWgs84(500000, 300000)
// @ts-expect-error Only northern zones 28–30 are supported.
versUtm(lon, lat, 31)
// @ts-expect-error Numeric arguments are not parsed implicitly.
depuisUtm('500000', 3000000, 29)
// @ts-expect-error The registrar needs a defs method.
enregistrer({})
