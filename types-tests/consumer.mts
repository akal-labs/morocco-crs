import {
  EPSG_1166_EXTENT, MOROCCO_EXTENT, GeodesyError, ZONE_BOUNDS,
  MERCHICH_GEOGRAPHIC, EPSG_1166_ACCURACY_M, MERCHICH_WGS84_SHIFT,
  WGS84, ZONES, UTM_ZONES, fromUtm, fromWgs84, register, formatDms,
  formatPosition, parseDms, merchichToWgs84, findZone, toUtm, toWgs84,
  wgs84ToMerchich, lambertZone
} from '@akal-labs/morocco-crs'
import type { ErrorCode, LambertCode, UtmCode, UtmZone, ZoneIdentifier, Quality } from '@akal-labs/morocco-crs'

const lon = parseDms('5 24 0 W', 'lon')
const lat = parseDms('33 18 0 N', 'lat')
const zone: ZoneIdentifier = findZone('ii').code
const lambert = fromWgs84(lon, lat, zone)
const lambertCode: LambertCode = lambertZone(lon, lat).code
const gps = toWgs84(lambert.x, lambert.y, lambertCode)
const utm = toUtm(gps.lon, gps.lat, UTM_ZONES[2])
const utmCode: UtmCode = utm.code
const utmZone: UtmZone = utm.zone
const back = fromUtm(utm.easting, utm.northing, utmZone)
const merchich = wgs84ToMerchich(back.lon, back.lat)
const roundTrip: Quality = merchichToWgs84(merchich.lon, merchich.lat)
const guaranteed: false = roundTrip.accuracyGuaranteed
const text: string = formatPosition(back, { decimals: 3 })
const dms: string = formatDms(back.lon, 'lon', { hemisphere: false })
const errorCode: ErrorCode = new GeodesyError('OUTSIDE_MOROCCO', 'example').code

// A callable registrar retains its additional methods and call signatures.
const client = Object.assign((code: string) => code, {
  defs(_code: string, _definition: string) {}, version: 'example'
})
const conversion: string = register(client)('EPSG:26191')
const version: string = register(client).version

void [utmCode, guaranteed, text, dms, errorCode, conversion, version, ZONES, WGS84, MOROCCO_EXTENT,
  EPSG_1166_EXTENT, ZONE_BOUNDS, MERCHICH_GEOGRAPHIC, EPSG_1166_ACCURACY_M, MERCHICH_WGS84_SHIFT]

// @ts-expect-error The source Lambert zone is required.
toWgs84(500000, 300000)
// @ts-expect-error Only northern zones 28–30 are supported.
toUtm(lon, lat, 31)
// @ts-expect-error Numeric arguments are not parsed implicitly.
fromUtm('500000', 3000000, 29)
// @ts-expect-error The registrar needs a defs method.
register({})
