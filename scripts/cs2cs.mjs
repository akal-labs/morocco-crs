// Batch calls to cs2cs (PROJ). No library code here: this is the independent reference.
import { spawnSync } from 'node:child_process'

const env = { ...process.env, LC_ALL: 'C', PROJ_NETWORK: 'OFF' }

export const versionProj = () => {
  const r = spawnSync('cs2cs', [], { encoding: 'utf8', env })
  const m = /Rel\. ([\d.]+)/.exec(`${r.stdout}${r.stderr}`)
  if (!m) throw new Error('cs2cs not found: install PROJ (apt-get install proj-bin).')
  return m[1]
}

/**
 * @param {string} source source CRS: "EPSG:26191" or a proj string ("+proj=...")
 * @param {string} target same
 * @param {number[][]} points [[a, b], ...]
 * @returns {number[][]} [[a, b], ...]
 */
export const cs2cs = (source, target, points) => {
  const args = ['-f', '%.10f']
  const add = crs => (crs.startsWith('+') ? args.push(...crs.split(/\s+/).filter(Boolean)) : args.push(crs))
  add(source)
  if (source.startsWith('+')) args.push('+to')
  add(target)
  const input = points.map(p => `${p[0].toFixed(10)} ${p[1].toFixed(10)}`).join('\n') + '\n'
  const r = spawnSync('cs2cs', args, { encoding: 'utf8', input, env, maxBuffer: 1 << 26 })
  if (r.status !== 0) throw new Error(`cs2cs failed: ${r.stderr}`)
  const lines = r.stdout.trim().split('\n')
  if (lines.length !== points.length) throw new Error(`cs2cs: ${lines.length} lines for ${points.length} points`)
  return lines.map(l => {
    const [a, b] = l.split(/\s+/).map(Number)
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error(`cs2cs: unreadable line "${l}"`)
    return [a, b]
  })
}

// Definitions written on the PROJ side: ellipsoid named clrk80ign (EPSG:7011) and the EPSG:1166 translation added explicitly,
// as `projinfo EPSG:26191` does. They are not copied from the library.
const TOWGS84 = '+towgs84=31,146,47,0,0,0,0'
export const PROJ_WGS84 = '+proj=longlat +datum=WGS84 +no_defs'
export const PROJ_LAMBERT = {
  1: `+proj=lcc +lat_1=33.3 +lat_0=33.3 +lon_0=-5.4 +k_0=0.999625769 +x_0=500000 +y_0=300000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  2: `+proj=lcc +lat_1=29.7 +lat_0=29.7 +lon_0=-5.4 +k_0=0.999615596 +x_0=500000 +y_0=300000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  3: `+proj=lcc +lat_1=26.1 +lat_0=26.1 +lon_0=-5.4 +k_0=0.999616304 +x_0=1200000 +y_0=400000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  4: `+proj=lcc +lat_1=22.5 +lat_0=22.5 +lon_0=-5.4 +k_0=0.999616437 +x_0=1500000 +y_0=400000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`
}
export const PROJ_MERCHICH = `+proj=longlat +ellps=clrk80ign ${TOWGS84} +no_defs`
