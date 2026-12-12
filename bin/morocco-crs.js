#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import {
  toWgs84, fromWgs84, parseDms, formatDms, findZone, GeodesyError
} from '../src/index.js'

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version

const HELP = `morocco-crs ${version}: Lambert Merchich <-> WGS 84 conversion

Usage
  morocco-crs <zone> <X> <Y>              Lambert Merchich (metres) to WGS 84
  morocco-crs --inverse <zone|auto> <lon> <lat>   WGS 84 to Lambert Merchich

Zone: 1 to 4, I to IV, or EPSG code (26191, 26192, 26194, 26195). "auto" (with --inverse) picks it by latitude.
Longitude then latitude: decimal degrees or DMS (33°18'00"N, "5 24 0 W", ...). With letters, the "N/S then E/W" order is recognised too.

Options
  --inverse   WGS 84 to Lambert direction
  --dms       output in degrees-minutes-seconds
  --json      JSON output (EPSG metadata and warnings included)
  --help      this help        --version   version number

Examples
  morocco-crs 26191 500000 300000
  morocco-crs --inverse 26191 -5.4 33.3
  morocco-crs --inverse auto "33°18'N" "5°24'W" --json

Nominal EPSG:1166 value: 7 m, no guarantee on the ground. Warning outside the published extent.
Exit codes: 0 success, 1 computation or input error, 2 incorrect usage.
`

const OPTIONS = new Set(['--inverse', '--dms', '--json', '--help', '--version'])

const parseArgs = argv => {
  const options = new Set()
  const positional = []
  for (const a of argv) {
    if (a.startsWith('--')) {
      if (!OPTIONS.has(a)) throw Object.assign(new Error(`Unknown option: ${a}`), { usage: true })
      options.add(a)
    } else positional.push(a)
  }
  return { options, positional }
}

const toNumber = (text, name) => {
  const v = Number(text.replace(',', '.'))
  if (text.trim() === '' || !Number.isFinite(v)) throw new GeodesyError('INVALID_INPUT', `${name}: a number is expected (received "${text}").`)
  return v
}

const main = argv => {
  const { options, positional } = parseArgs(argv)
  if (options.has('--help')) return console.log(HELP)
  if (options.has('--version')) return console.log(version)
  if (positional.length !== 3) throw Object.assign(new Error('Three arguments expected: <zone> <X> <Y>.'), { usage: true })
  const [zoneText, a, b] = positional
  const json = options.has('--json')
  const dms = options.has('--dms')

  let result
  if (options.has('--inverse')) {
    // Default order is "longitude latitude"; if the letters say "N/S then E/W/O", the order is swapped.
    const inverse = /[NS]/i.test(a) && /[EWO]/i.test(b)
    const lon = parseDms(inverse ? b : a, 'lon')
    const lat = parseDms(inverse ? a : b, 'lat')
    result = fromWgs84(lon, lat, zoneText === 'auto' ? undefined : zoneText)
    result.input = { lon, lat }
  } else {
    result = toWgs84(toNumber(a, 'X'), toNumber(b, 'Y'), zoneText)
    result.input = { x: toNumber(a, 'X'), y: toNumber(b, 'Y') }
  }

  if (json) return console.log(JSON.stringify(result, null, 2))
  const zone = findZone(result.zone)
  const lines = [`${zone.code}  ${zone.name} (zone ${['I', 'II', 'III', 'IV'][zone.zone - 1]})`]
  if (options.has('--inverse')) {
    lines.push(`X  ${result.x.toFixed(3)} m`, `Y  ${result.y.toFixed(3)} m`)
  } else if (dms) {
    lines.push(`latitude   ${formatDms(result.lat, 'lat')}`, `longitude  ${formatDms(result.lon, 'lon')}`)
  } else {
    lines.push(`latitude   ${result.lat.toFixed(9)}`, `longitude  ${result.lon.toFixed(9)}`)
  }
  lines.push(`nominal value  ${result.accuracyM} m (${result.accuracySource}), no guarantee on the ground`)
  for (const w of result.warnings) lines.push(`warning  ${w}`)
  console.log(lines.join('\n'))
}

try {
  main(process.argv.slice(2))
} catch (e) {
  if (e.usage) {
    console.error(`${e.message}\nTry: morocco-crs --help`)
    process.exit(2)
  }
  if (e instanceof GeodesyError) {
    console.error(`Error: ${e.message}`)
    process.exit(1)
  }
  throw e
}
