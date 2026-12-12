/*
 * Définitions proj4 du Maroc. Paramètres relus avec `projinfo EPSG:2619x` (PROJ 8.2.1, base EPSG)
 * et comparés à des sorties PROJ figées : voir bench/README.md. Ellipsoïde Clarke 1880 (IGN) : a = 6378249,2 m,
 * 1/f = 293,466021293627 (EPSG:7011). Méridien d'origine commun : 6 grades ouest de Greenwich = -5,4°.
 */

/** Translation géocentrique Merchich -> WGS 84 de la transformation EPSG:1166 (mètres). */
export const TRANSLATION_MERCHICH_WGS84 = Object.freeze({ dx: 31, dy: 146, dz: 47 })
/** Valeur nominale du registre EPSG, pas une mesure ni une garantie de la bibliothèque. */
export const PRECISION_EPSG_1166_M = 7

export const ELLIPSOIDE_MERCHICH = Object.freeze({ a: 6378249.2, rf: 293.4660212936269 })
export const MERIDIEN_LAMBERT = -5.4
const ELLIPSOIDE = `+a=${ELLIPSOIDE_MERCHICH.a} +rf=${ELLIPSOIDE_MERCHICH.rf}`
const { dx, dy, dz } = TRANSLATION_MERCHICH_WGS84
const DATUM = `+towgs84=${dx},${dy},${dz},0,0,0,0`

/** Merchich géographique (EPSG:4261), même ellipsoïde et même translation que les quatre zones. */
export const MERCHICH_GEOGRAPHIQUE = Object.freeze({
  code: 'EPSG:4261',
  nom: 'Merchich',
  definition: `+proj=longlat ${ELLIPSOIDE} ${DATUM} +no_defs`
})

export const WGS84 = '+proj=longlat +datum=WGS84 +no_defs'

const lambert = (zone, code, nom, lat0, k0, x0, y0) =>
  Object.freeze({
    zone,
    code,
    nom,
    latOrigine: lat0,
    k0,
    x0,
    y0,
    definition: `+proj=lcc +lat_1=${lat0} +lat_0=${lat0} +lon_0=${MERIDIEN_LAMBERT} +k_0=${k0} +x_0=${x0} +y_0=${y0} ${ELLIPSOIDE} ${DATUM} +units=m +no_defs`
  })

/** Les quatre zones Lambert conique conforme (1 parallèle) du Maroc. `latOrigine` = 37, 33, 29, 25 grades. */
export const ZONES = Object.freeze([
  lambert(1, 'EPSG:26191', 'Merchich / Nord Maroc', 33.3, 0.999625769, 500000, 300000),
  lambert(2, 'EPSG:26192', 'Merchich / Sud Maroc', 29.7, 0.999615596, 500000, 300000),
  lambert(3, 'EPSG:26194', 'Merchich / Sahara Nord', 26.1, 0.999616304, 1200000, 400000),
  lambert(4, 'EPSG:26195', 'Merchich / Sahara Sud', 22.5, 0.999616437, 1500000, 400000)
])

/** UTM WGS 84 couvrant le Maroc : fuseaux 28 (18°O-12°O), 29 (12°O-6°O) et 30 (6°O-0°). */
export const ZONES_UTM = Object.freeze([28, 29, 30])

export const definitionUtm = fuseau => `+proj=utm +zone=${fuseau} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`

/**
 * Enregistre sous leur code EPSG les quatre zones, Merchich (EPSG:4261) et les UTM 28N-30N
 * dans l'instance proj4 fournie. Attention : proj4.defs est global à l'instance.
 * @template {{ defs(code: string, definition: string): unknown }} T
 * @param {T} proj4
 */
export const enregistrer = proj4 => {
  for (const z of ZONES) proj4.defs(z.code, z.definition)
  proj4.defs(MERCHICH_GEOGRAPHIQUE.code, MERCHICH_GEOGRAPHIQUE.definition)
  for (const f of ZONES_UTM) proj4.defs(`EPSG:${32600 + f}`, definitionUtm(f))
  return proj4
}
