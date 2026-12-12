import { ELLIPSOIDE_MERCHICH, MERIDIEN_LAMBERT, TRANSLATION_MERCHICH_WGS84, ZONES } from './definitions.js'

const RAD = Math.PI / 180
const { sin, cos, tan, atan, atan2, atanh, sinh, cosh, asinh, hypot, sqrt } = Math
const ellipsoide = (a, rf) => {
  const f = 1 / rf
  const e2 = f * (2 - f)
  return { a, f, e2, e: sqrt(e2) }
}
const merchich = ellipsoide(ELLIPSOIDE_MERCHICH.a, ELLIPSOIDE_MERCHICH.rf)
const wgs84 = ellipsoide(6378137, 298.257223563)
const rayonVertical = ({ a, e2 }, phi) => a / sqrt(1 - e2 * sin(phi) ** 2)

// EPSG:1166 : hauteur nulle à l'entrée de chaque conversion 2D, hauteur calculée écartée à la sortie.
const changerDatum = (lon, lat, source, cible, sens) => {
  const lambda = lon * RAD
  const phi = lat * RAD
  const r = rayonVertical(source, phi)
  const { dx, dy, dz } = TRANSLATION_MERCHICH_WGS84
  const X = r * cos(phi) * cos(lambda) + sens * dx
  const Y = r * cos(phi) * sin(lambda) + sens * dy
  const Z = r * (1 - source.e2) * sin(phi) + sens * dz
  const p = hypot(X, Y)
  let latitude = atan2(Z, p * (1 - cible.e2))
  for (let i = 0; i < 8; i++) {
    latitude = atan2(Z + cible.e2 * rayonVertical(cible, latitude) * sin(latitude), p)
  }
  return [atan2(Y, X) / RAD, latitude / RAD]
}

export const datumVersWgs84 = (lon, lat) => changerDatum(lon, lat, merchich, wgs84, 1)
export const datumVersMerchich = (lon, lat) => changerDatum(lon, lat, wgs84, merchich, -1)

// Latitude isométrique et son inverse par point fixe, communs aux deux projections conformes.
const isometrique = (e, phi) => asinh(tan(phi)) - e * atanh(e * sin(phi))
const depuisIsometrique = (e, q) => {
  let phi = atan(sinh(q))
  for (let i = 0; i < 8; i++) phi = atan(sinh(q + e * atanh(e * sin(phi))))
  return phi
}

// EPSG Guidance Note 7-2, méthode 9801 (Lambert conique conforme, 1 parallèle).
const lambdaLambert = MERIDIEN_LAMBERT * RAD
const parametresLambert = ZONES.map(({ latOrigine, k0 }) => {
  const phi0 = latOrigine * RAD
  const n = sin(phi0)
  const rho0 = k0 * rayonVertical(merchich, phi0) * cos(phi0) / n
  return { n, rho0, q0: isometrique(merchich.e, phi0) }
})

export const projeterLambert = (lon, lat, { zone, x0, y0 }) => {
  const { n, rho0, q0 } = parametresLambert[zone - 1]
  const rho = rho0 * Math.exp(n * (q0 - isometrique(merchich.e, lat * RAD)))
  const theta = n * (lon * RAD - lambdaLambert)
  return [x0 + rho * sin(theta), y0 + rho0 - rho * cos(theta)]
}

export const deprojeterLambert = (x, y, { zone, x0, y0 }) => {
  const { n, rho0, q0 } = parametresLambert[zone - 1]
  const dx = x - x0
  const dy = rho0 - (y - y0)
  const rho = hypot(dx, dy)
  const lambda = lambdaLambert + atan2(dx, dy) / n
  const q = q0 - Math.log(rho / rho0) / n
  return [lambda / RAD, depuisIsometrique(merchich.e, q) / RAD]
}

// EPSG Guidance Note 7-2, méthode 9807 (Mercator transverse). Série de Krüger d'ordre 4.
const n = wgs84.f / (2 - wgs84.f)
const n2 = n ** 2, n3 = n ** 3, n4 = n ** 4
const echelleUtm = 0.9996 * wgs84.a / (1 + n) * (1 + n2 / 4 + n4 / 64)
const meridienUtm = fuseau => (6 * fuseau - 183) * RAD
const estUtm = 500000
const coefficientsDirects = [
  n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180,
  13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440,
  61 * n3 / 240 - 103 * n4 / 140,
  49561 * n4 / 161280
]
const coefficientsInverses = [
  n / 2 - 2 * n2 / 3 + 37 * n3 / 96 - n4 / 360,
  n2 / 48 + n3 / 15 - 437 * n4 / 1440,
  17 * n3 / 480 - 37 * n4 / 840,
  4397 * n4 / 161280
]

const serieUtm = (xi, eta, coefficients, sens) => {
  let x = xi, y = eta
  for (let i = 0; i < coefficients.length; i++) {
    const j = 2 * (i + 1)
    const h = sens * coefficients[i]
    x += h * sin(j * xi) * cosh(j * eta)
    y += h * cos(j * xi) * sinh(j * eta)
  }
  return [x, y]
}

export const projeterUtm = (lon, lat, fuseau) => {
  const lambda = lon * RAD - meridienUtm(fuseau)
  const t = sinh(isometrique(wgs84.e, lat * RAD))
  const xi = atan2(t, cos(lambda))
  const eta = asinh(sin(lambda) / hypot(t, cos(lambda)))
  const [x, y] = serieUtm(xi, eta, coefficientsDirects, 1)
  return [estUtm + echelleUtm * y, echelleUtm * x]
}

export const deprojeterUtm = (est, nord, fuseau) => {
  const x = nord / echelleUtm
  const y = (est - estUtm) / echelleUtm
  // Limites larges pour l'emprise prise en charge, y compris les fuseaux forcés ; pas de repliement périodique.
  if (x < 0 || x > Math.PI / 2 || Math.abs(y) > 1) return [NaN, NaN]
  const [xi, eta] = serieUtm(x, y, coefficientsInverses, -1)
  const lambda = meridienUtm(fuseau) + atan2(sinh(eta), cos(xi))
  const q = asinh(sin(xi) / hypot(sinh(eta), cos(xi)))
  return [lambda / RAD, depuisIsometrique(wgs84.e, q) / RAD]
}
