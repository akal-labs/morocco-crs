import { fromWgs84, toWgs84, toUtm } from '../src/index.js'

// Synthetic longitude and latitude, in decimal degrees.
const input = { lon: -6, lat: 33.5 }
const lambert = fromWgs84(input.lon, input.lat, 'I')
const wgs84 = toWgs84(lambert.x, lambert.y, lambert.zone)
const utm = toUtm(input.lon, input.lat)

console.log(`${lambert.code}: ${lambert.x.toFixed(3)} E, ${lambert.y.toFixed(3)} N (m)`)
console.log(`WGS 84 round trip: ${wgs84.lon.toFixed(8)}, ${wgs84.lat.toFixed(8)} (lon, lat)`)
console.log(`${utm.code}: ${utm.easting.toFixed(3)} E, ${utm.northing.toFixed(3)} N (m)`)
console.log('The round trip demonstrates the API, not accuracy on the ground.')
