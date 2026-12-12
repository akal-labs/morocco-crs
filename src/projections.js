import { MERCHICH_ELLIPSOID, LAMBERT_MERIDIAN, MERCHICH_WGS84_SHIFT, ZONES } from './definitions.js'

const RAD = Math.PI / 180
const { sin, cos, tan, atan, atan2, atanh, sinh, cosh, asinh, hypot, sqrt } = Math
const ellipsoid = (a, rf) => {
  const f = 1 / rf
  const e2 = f * (2 - f)
  return { a, f, e2, e: sqrt(e2) }
}
const merchich = ellipsoid(MERCHICH_ELLIPSOID.a, MERCHICH_ELLIPSOID.rf)
const wgs84 = ellipsoid(6378137, 298.257223563)
const primeVerticalRadius = ({ a, e2 }, phi) => a / sqrt(1 - e2 * sin(phi) ** 2)

// EPSG:1166: zero height on input of each 2D conversion, computed height discarded on output.
const shiftDatum = (lon, lat, source, target, direction) => {
  const lambda = lon * RAD
  const phi = lat * RAD
  const r = primeVerticalRadius(source, phi)
  const { dx, dy, dz } = MERCHICH_WGS84_SHIFT
  const X = r * cos(phi) * cos(lambda) + direction * dx
  const Y = r * cos(phi) * sin(lambda) + direction * dy
  const Z = r * (1 - source.e2) * sin(phi) + direction * dz
  const p = hypot(X, Y)
  let latitude = atan2(Z, p * (1 - target.e2))
  for (let i = 0; i < 8; i++) {
    latitude = atan2(Z + target.e2 * primeVerticalRadius(target, latitude) * sin(latitude), p)
  }
  return [atan2(Y, X) / RAD, latitude / RAD]
}

export const datumToWgs84 = (lon, lat) => shiftDatum(lon, lat, merchich, wgs84, 1)
export const datumToMerchich = (lon, lat) => shiftDatum(lon, lat, wgs84, merchich, -1)

// Isometric latitude and its fixed-point inverse, shared by both conformal projections.
const isometricLatitude = (e, phi) => asinh(tan(phi)) - e * atanh(e * sin(phi))
const fromIsometric = (e, q) => {
  let phi = atan(sinh(q))
  for (let i = 0; i < 8; i++) phi = atan(sinh(q + e * atanh(e * sin(phi))))
  return phi
}

// EPSG Guidance Note 7-2, method 9801 (Lambert conic conformal, 1 parallel).
const lambertLambda = LAMBERT_MERIDIAN * RAD
const lambertParameters = ZONES.map(({ latOrigin, k0 }) => {
  const phi0 = latOrigin * RAD
  const n = sin(phi0)
  const rho0 = k0 * primeVerticalRadius(merchich, phi0) * cos(phi0) / n
  return { n, rho0, q0: isometricLatitude(merchich.e, phi0) }
})

export const projectLambert = (lon, lat, { zone, x0, y0 }) => {
  const { n, rho0, q0 } = lambertParameters[zone - 1]
  const rho = rho0 * Math.exp(n * (q0 - isometricLatitude(merchich.e, lat * RAD)))
  const theta = n * (lon * RAD - lambertLambda)
  return [x0 + rho * sin(theta), y0 + rho0 - rho * cos(theta)]
}

export const unprojectLambert = (x, y, { zone, x0, y0 }) => {
  const { n, rho0, q0 } = lambertParameters[zone - 1]
  const dx = x - x0
  const dy = rho0 - (y - y0)
  const rho = hypot(dx, dy)
  const lambda = lambertLambda + atan2(dx, dy) / n
  const q = q0 - Math.log(rho / rho0) / n
  return [lambda / RAD, fromIsometric(merchich.e, q) / RAD]
}

// EPSG Guidance Note 7-2, method 9807 (Transverse Mercator). Order-4 Krüger series.
const n = wgs84.f / (2 - wgs84.f)
const n2 = n ** 2, n3 = n ** 3, n4 = n ** 4
const utmScale = 0.9996 * wgs84.a / (1 + n) * (1 + n2 / 4 + n4 / 64)
const utmMeridian = zone => (6 * zone - 183) * RAD
const utmFalseEasting = 500000
const forwardCoefficients = [
  n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180,
  13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440,
  61 * n3 / 240 - 103 * n4 / 140,
  49561 * n4 / 161280
]
const inverseCoefficients = [
  n / 2 - 2 * n2 / 3 + 37 * n3 / 96 - n4 / 360,
  n2 / 48 + n3 / 15 - 437 * n4 / 1440,
  17 * n3 / 480 - 37 * n4 / 840,
  4397 * n4 / 161280
]

const krugerSeries = (xi, eta, coefficients, direction) => {
  let x = xi, y = eta
  for (let i = 0; i < coefficients.length; i++) {
    const j = 2 * (i + 1)
    const h = direction * coefficients[i]
    x += h * sin(j * xi) * cosh(j * eta)
    y += h * cos(j * xi) * sinh(j * eta)
  }
  return [x, y]
}

export const projectUtm = (lon, lat, zone) => {
  const lambda = lon * RAD - utmMeridian(zone)
  const t = sinh(isometricLatitude(wgs84.e, lat * RAD))
  const xi = atan2(t, cos(lambda))
  const eta = asinh(sin(lambda) / hypot(t, cos(lambda)))
  const [x, y] = krugerSeries(xi, eta, forwardCoefficients, 1)
  return [utmFalseEasting + utmScale * y, utmScale * x]
}

export const unprojectUtm = (easting, northing, zone) => {
  const x = northing / utmScale
  const y = (easting - utmFalseEasting) / utmScale
  // Wide limits for the supported extent, including forced zones; no periodic wrap-around.
  if (x < 0 || x > Math.PI / 2 || Math.abs(y) > 1) return [NaN, NaN]
  const [xi, eta] = krugerSeries(x, y, inverseCoefficients, -1)
  const lambda = utmMeridian(zone) + atan2(sinh(eta), cos(xi))
  const q = asinh(sin(xi) / hypot(sinh(eta), cos(xi)))
  return [lambda / RAD, fromIsometric(wgs84.e, q) / RAD]
}
