// Appel de cs2cs (PROJ) par lots. Aucun code de la bibliothèque ici : c'est la référence indépendante.
import { spawnSync } from 'node:child_process'

const env = { ...process.env, LC_ALL: 'C', PROJ_NETWORK: 'OFF' }

export const versionProj = () => {
  const r = spawnSync('cs2cs', [], { encoding: 'utf8', env })
  const m = /Rel\. ([\d.]+)/.exec(`${r.stdout}${r.stderr}`)
  if (!m) throw new Error('cs2cs introuvable : installer PROJ (apt-get install proj-bin).')
  return m[1]
}

/**
 * @param {string} source CRS source : « EPSG:26191 » ou chaîne proj (« +proj=... »)
 * @param {string} cible idem
 * @param {number[][]} points [[a, b], ...]
 * @returns {number[][]} [[a, b], ...]
 */
export const cs2cs = (source, cible, points) => {
  const args = ['-f', '%.10f']
  const ajouter = crs => (crs.startsWith('+') ? args.push(...crs.split(/\s+/).filter(Boolean)) : args.push(crs))
  ajouter(source)
  if (source.startsWith('+')) args.push('+to')
  ajouter(cible)
  const entree = points.map(p => `${p[0].toFixed(10)} ${p[1].toFixed(10)}`).join('\n') + '\n'
  const r = spawnSync('cs2cs', args, { encoding: 'utf8', input: entree, env, maxBuffer: 1 << 26 })
  if (r.status !== 0) throw new Error(`cs2cs a échoué : ${r.stderr}`)
  const lignes = r.stdout.trim().split('\n')
  if (lignes.length !== points.length) throw new Error(`cs2cs : ${lignes.length} lignes pour ${points.length} points`)
  return lignes.map(l => {
    const [a, b] = l.split(/\s+/).map(Number)
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error(`cs2cs : ligne illisible « ${l} »`)
    return [a, b]
  })
}

// Définitions écrites côté PROJ : ellipsoïde nommé clrk80ign (EPSG:7011) et translation EPSG:1166 ajoutée explicitement,
// comme le fait `projinfo EPSG:26191`. Elles ne sont pas copiées depuis la bibliothèque.
const TOWGS84 = '+towgs84=31,146,47,0,0,0,0'
export const PROJ_WGS84 = '+proj=longlat +datum=WGS84 +no_defs'
export const PROJ_LAMBERT = {
  1: `+proj=lcc +lat_1=33.3 +lat_0=33.3 +lon_0=-5.4 +k_0=0.999625769 +x_0=500000 +y_0=300000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  2: `+proj=lcc +lat_1=29.7 +lat_0=29.7 +lon_0=-5.4 +k_0=0.999615596 +x_0=500000 +y_0=300000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  3: `+proj=lcc +lat_1=26.1 +lat_0=26.1 +lon_0=-5.4 +k_0=0.999616304 +x_0=1200000 +y_0=400000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`,
  4: `+proj=lcc +lat_1=22.5 +lat_0=22.5 +lon_0=-5.4 +k_0=0.999616437 +x_0=1500000 +y_0=400000 +ellps=clrk80ign ${TOWGS84} +units=m +no_defs`
}
export const PROJ_MERCHICH = `+proj=longlat +ellps=clrk80ign ${TOWGS84} +no_defs`
