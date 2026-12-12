import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { findZone, fromWgs84, toWgs84 } from '@akal-labs/morocco-crs'

const serverPath = fileURLToPath(new URL('../server.js', import.meta.url))
const transport = () => new StdioClientTransport({ command: process.execPath, args: [serverPath] })
const identity = { name: 'morocco-crs-test', version: '0.1.0' }
const client = new Client(identity)
before(() => client.connect(transport(), { timeout: 5000 }))
after(() => client.close())

const call = (name, args, connection = client) => connection.callTool({ name, arguments: args })
const success = async (name, args, connection) => {
  const result = await call(name, args, connection)
  assert.notEqual(result.isError, true, JSON.stringify(result.content))
  assert.ok(Array.isArray(result.structuredContent.warnings))
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent)
  return result.structuredContent
}

const lambert = fromWgs84(-15, 24)
const utm = { easting: 221293.7342662959, northing: 3710748.6579777948, zone: 30 }
const near = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) < tolerance,
  `${actual} should be within ${tolerance} of ${expected}`)

test('advertises exactly seven tools with strict input schemas', async () => {
  assert.equal(client.getProtocolEra(), 'legacy')
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(t => t.name).sort(), [
    'find_zone', 'format_dms', 'from_utm', 'from_wgs84', 'parse_dms', 'to_utm', 'to_wgs84'
  ])
  for (const { inputSchema } of tools) assert.equal(inputSchema.additionalProperties, false)
  const format = tools.find(t => t.name === 'format_dms')
  assert.equal(format.inputSchema.properties.options.additionalProperties, false)
})

test('to_wgs84 keeps longitude first and preserves core warnings', async () => {
  const { x, y, zone } = lambert
  const result = await success('to_wgs84', { x, y, zone })
  assert.deepEqual(result, toWgs84(x, y, zone))
  assert.ok(result.warnings.length > 0)
  near(result.lon, -15, 1e-6)
  near(result.lat, 24, 1e-6)
})

test('from_wgs84 selects the Lambert zone when omitted and preserves warnings', async () => {
  const result = await success('from_wgs84', { lon: -15, lat: 24 })
  assert.deepEqual(result, lambert)
  assert.equal(result.code, 'EPSG:26195')
  assert.ok(result.warnings.length > 0)
})

test('find_zone returns the Lambert definition', async () => {
  assert.deepEqual(await success('find_zone', { zone: 'II' }), { ...findZone('II'), warnings: [] })
})

test('to_utm returns easting and northing in metres in zone 30N', async () => {
  const result = await success('to_utm', { lon: -6, lat: 33.5 })
  near(result.easting, utm.easting, 1e-3)
  near(result.northing, utm.northing, 1e-3)
  assert.equal(result.zone, utm.zone)
  assert.equal(result.hemisphere, 'N')
  assert.equal(result.code, 'EPSG:32630')
  assert.deepEqual(result.warnings, [])
})

test('from_utm returns signed longitude and latitude in decimal degrees', async () => {
  const result = await success('from_utm', utm)
  near(result.lon, -6, 1e-6)
  near(result.lat, 33.5, 1e-6)
  assert.equal(result.code, 'EPSG:32630')
  assert.deepEqual(result.warnings, [])
})

test('format_dms applies the axis and options to a single angle', async () => {
  const result = await success('format_dms', { value: -5.4, axis: 'lon', options: { decimals: 1, hemisphere: false } })
  assert.deepEqual(result, { text: `-5°24'00.0"`, warnings: [] })
})

test('parse_dms reads O as west', async () => {
  assert.deepEqual(await success('parse_dms', { text: '5 24 0 O', axis: 'lon' }), { value: -5.4, warnings: [] })
})

test('rejects unknown fields, missing zones and numeric strings', async () => {
  for (const [name, args, field] of [
    ['find_zone', { zone: 'I', extra: true }, /extra/],
    ['format_dms', { value: -5.4, axis: 'lon', options: { extra: true } }, /options/],
    ['to_wgs84', { x: 500000, y: 300000 }, /zone/],
    ['from_wgs84', { lon: '-6', lat: 33.5 }, /lon/]
  ]) {
    const result = await call(name, args)
    assert.equal(result.isError, true)
    assert.match(result.content[0].text, /INVALID_INPUT:/)
    assert.match(result.content[0].text, field)
  }
})

test('returns GeodesyError codes to the client', async () => {
  for (const [name, args, code] of [
    ['find_zone', { zone: 'EPSG:26193' }, /^UNKNOWN_ZONE:/],
    ['from_utm', { ...utm, zone: 31 }, /^UNKNOWN_ZONE:/],
    ['from_wgs84', { lon: 33.5, lat: -6 }, /^OUTSIDE_MOROCCO:/],
    ['format_dms', { value: 91, axis: 'lat' }, /^INVALID_INPUT:/],
    ['parse_dms', { text: '5 60 0 W', axis: 'lon' }, /^INVALID_DMS:/],
    ['parse_dms', { text: '9'.repeat(320) }, /^INVALID_DMS:/]
  ]) {
    const result = await call(name, args)
    assert.equal(result.isError, true)
    assert.match(result.content[0].text, code)
  }
})

test('also negotiates the modern stdio protocol', async t => {
  const modern = new Client(identity, { versionNegotiation: { mode: 'auto' } })
  t.after(() => modern.close())
  await modern.connect(transport(), { timeout: 5000 })
  assert.equal(modern.getProtocolEra(), 'modern')
  assert.deepEqual(await success('parse_dms', { text: '33 18 N' }, modern), { value: 33.3, warnings: [] })
})
