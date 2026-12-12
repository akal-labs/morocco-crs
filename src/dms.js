import { GeodesyError, finiteNumber } from './errors.js'

/**
 * Formats decimal degrees as degrees-minutes-seconds, e.g. 33°18'00.00"N.
 * @param {number} value signed decimal degrees
 * @param {'lat'|'lon'} axis selects the N/S or E/W letters
 * @param {{decimals?: number, hemisphere?: boolean}} [options] `hemisphere: false` gives a "-" sign instead of the letter
 */
export const formatDms = (value, axis, { decimals = 2, hemisphere = true } = {}) => {
  finiteNumber(value, 'value')
  if (axis !== 'lat' && axis !== 'lon') throw new GeodesyError('INVALID_INPUT', "axis: 'lat' or 'lon' expected.")
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
    throw new GeodesyError('INVALID_INPUT', 'decimals: an integer from 0 to 6 is expected.')
  }
  const limit = axis === 'lat' ? 90 : 180
  if (Math.abs(value) > limit) {
    throw new GeodesyError('INVALID_INPUT', `${axis === 'lat' ? 'Latitude' : 'Longitude'} outside ±${limit}°: ${value}.`)
  }
  const unit = 10 ** decimals
  // Integer arithmetic: seconds rounding propagates cleanly to minutes and degrees.
  const n = Math.round(Math.abs(value) * 3600 * unit)
  const deg = Math.floor(n / (3600 * unit))
  const rest = n - deg * 3600 * unit
  const min = Math.floor(rest / (60 * unit))
  const sec = ((rest - min * 60 * unit) / unit).toFixed(decimals).padStart(decimals ? 3 + decimals : 2, '0')
  const negative = value < 0 && n > 0
  const letter = axis === 'lat' ? (negative ? 'S' : 'N') : negative ? 'W' : 'E'
  const sign = !hemisphere && negative ? '-' : ''
  return `${sign}${deg}°${String(min).padStart(2, '0')}'${sec}"${hemisphere ? letter : ''}`
}

/** Formats a position: `33°18'00.00"N 5°24'00.00"W`. */
export const formatPosition = ({ lon, lat }, options) => `${formatDms(lat, 'lat', options)} ${formatDms(lon, 'lon', options)}`

const dmsError = (text, reason) => new GeodesyError('INVALID_DMS', `Unreadable angle "${text}": ${reason}.`)

/**
 * Parses an angle into decimal degrees. Accepted forms: `33°18'00"N`, `5 24 0 W`, `-5°24'`, `N33 18 0`, `33.3`, `33,3 N`.
 * Letters: N, S, E, W, and O (French "ouest", west). An S, W or O letter gives a negative angle;
 * a letter combined with a "-" sign is rejected.
 * @param {string} text
 * @param {'lat'|'lon'} [axis] if given, checks the letter and the range
 */
export const parseDms = (text, axis) => {
  if (typeof text !== 'string' || !text.trim()) throw dmsError(String(text), 'a non-empty string is expected')
  let t = text.trim().toUpperCase()
  const letters = t.match(/[A-Z]/g) ?? []
  if (letters.length > 1 || (letters.length === 1 && !'NSEWO'.includes(letters[0]))) {
    throw dmsError(text, 'only one letter N, S, E, W or O is allowed')
  }
  const letter = letters[0]
  t = t.replace(/[A-Z]/g, ' ').replace(/[°º˚]/g, ' ').replace(/''|[′’'″”"]/g, ' ').replace(/,/g, '.').trim()
  const negativeSign = t.startsWith('-')
  t = t.replace(/^[+-]/, '').trim()
  const parts = t.split(/\s+/)
  if (!t || parts.length > 3 || !parts.every(m => /^\d+(\.\d+)?$|^\.\d+$/.test(m))) {
    throw dmsError(text, 'expected format: degrees [minutes [seconds]] with a letter or a sign')
  }
  const [d, m = 0, s = 0] = parts.map(Number)
  if (parts.length > 1 && !Number.isInteger(d)) throw dmsError(text, 'whole degrees are expected when minutes are given')
  if (parts.length > 2 && !Number.isInteger(m)) throw dmsError(text, 'whole minutes are expected when seconds are given')
  if (m >= 60 || s >= 60) throw dmsError(text, 'minutes and seconds must be less than 60')
  if (negativeSign && letter) throw dmsError(text, 'a "-" sign and a letter cannot be combined')
  if (axis === 'lat' && letter && !'NS'.includes(letter)) throw dmsError(text, 'a latitude takes N or S')
  if (axis === 'lon' && letter && !'EWO'.includes(letter)) throw dmsError(text, 'a longitude takes E, W or O')
  const value = d + m / 60 + s / 3600
  const limit = axis === 'lat' ? 90 : axis === 'lon' ? 180 : Infinity
  if (value > limit) throw dmsError(text, `magnitude greater than ${limit}°`)
  return negativeSign || (letter && 'SWO'.includes(letter)) ? -value : value
}
