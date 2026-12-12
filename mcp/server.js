import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod/v4'
import {
  GeodesyError, toWgs84, fromWgs84, findZone, toUtm, fromUtm, formatDms, parseDms
} from '@akal-labs/morocco-crs'
import pkg from './package.json' with { type: 'json' }

const geographic = {
  lon: z.number().describe('WGS 84 longitude in signed decimal degrees. West is negative.'),
  lat: z.number().describe('WGS 84 latitude in signed decimal degrees. South is negative.')
}
const lambertZone = z.union([z.number(), z.string()])
  .describe('Lambert zone: 1–4, I–IV, or EPSG:26191, 26192, 26194 or 26195 (code or number).')
const utmZone = z.number().describe('Northern WGS 84 UTM zone number: 28, 29 or 30.')
const axis = z.enum(['lon', 'lat']).describe('lon for longitude; lat for latitude.')

function strictInput(fields) {
  const schema = z.strictObject(fields)
  return {
    '~standard': {
      ...schema['~standard'],
      validate(value) {
        const result = schema.safeParse(value)
        if (result.success) return { value: result.data }
        return { issues: [{ message: `INVALID_INPUT: ${z.prettifyError(result.error)}` }] }
      }
    }
  }
}

function createServer() {
  const server = new McpServer({ name: pkg.name, version: pkg.version }, { openTelemetry: false })

  const tool = (name, description, fields, run) => server.registerTool(name, {
    description,
    inputSchema: strictInput(fields),
    annotations: { readOnlyHint: true, openWorldHint: false }
  }, args => {
    try {
      const structuredContent = { warnings: [], ...run(args) }
      return { structuredContent, content: [{ type: 'text', text: JSON.stringify(structuredContent) }] }
    } catch (error) {
      if (!(error instanceof GeodesyError)) throw error
      return { isError: true, content: [{ type: 'text', text: `${error.code}: ${error.message}` }] }
    }
  })

  tool('to_wgs84', 'Convert Merchich Lambert (easting, northing) to WGS 84 (longitude, latitude) in decimal degrees.', {
    x: z.number().describe('Source Lambert easting in metres.'),
    y: z.number().describe('Source Lambert northing in metres.'),
    zone: lambertZone
  }, ({ x, y, zone }) => toWgs84(x, y, zone))

  tool('from_wgs84', 'Convert WGS 84 (longitude, latitude) to Merchich Lambert (easting, northing) in metres.', {
    ...geographic,
    zone: lambertZone.optional().describe('Target Lambert zone. Omit to choose by latitude. ' + lambertZone.description)
  }, ({ lon, lat, zone }) => fromWgs84(lon, lat, zone))

  tool('find_zone', 'Look up a Merchich Lambert zone by identifier. No coordinates needed.', {
    zone: lambertZone
  }, ({ zone }) => findZone(zone))

  tool('to_utm', 'Convert WGS 84 (longitude, latitude) to northern UTM (easting, northing) in metres.', {
    ...geographic,
    zone: utmZone.optional().describe('Target UTM zone. Omit to choose by longitude. ' + utmZone.description)
  }, ({ lon, lat, zone }) => toUtm(lon, lat, zone))

  tool('from_utm', 'Convert northern WGS 84 UTM (easting, northing) to WGS 84 (longitude, latitude) in decimal degrees.', {
    easting: z.number().describe('Source UTM easting in metres.'),
    northing: z.number().describe('Source UTM northing in metres.'),
    zone: utmZone
  }, ({ easting, northing, zone }) => fromUtm(easting, northing, zone))

  tool('format_dms', 'Format one signed decimal angle as degrees, minutes and seconds (DMS).', {
    value: z.number().describe('Angle in signed decimal degrees.'),
    axis,
    options: z.strictObject({
      decimals: z.number().int().min(0).max(6).optional().describe('Decimal places for seconds. Default: 2.'),
      hemisphere: z.boolean().optional().describe('Use N/S/E/W instead of a sign. Default: true.')
    }).optional()
  }, ({ value, axis, options }) => ({ text: formatDms(value, axis, options) }))

  tool('parse_dms', 'Parse one DMS or decimal angle as signed decimal degrees.', {
    text: z.string().describe('One angle, e.g. 5 24 0 W. W or O means west. Do not mix a minus sign with a hemisphere.'),
    axis: axis.optional().describe('lon or lat. Supply to validate the range and hemisphere.')
  }, ({ text, axis }) => {
    const value = parseDms(text, axis)
    if (!Number.isFinite(value)) throw new GeodesyError('INVALID_DMS', 'The angle must be finite.')
    return { value }
  })
  return server
}

serveStdio(createServer)
