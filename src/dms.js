import { ErreurGeodesie, nombreFini } from './erreurs.js'

/**
 * Formate des degrés décimaux en degrés-minutes-secondes, ex. 33°18'00.00"N.
 * @param {number} valeur degrés décimaux, signés
 * @param {'lat'|'lon'} axe détermine les lettres N/S ou E/W
 * @param {{decimales?: number, hemisphere?: boolean}} [options] `hemisphere: false` donne un signe « - » au lieu de la lettre
 */
export const formaterDms = (valeur, axe, { decimales = 2, hemisphere = true } = {}) => {
  nombreFini(valeur, 'valeur')
  if (axe !== 'lat' && axe !== 'lon') throw new ErreurGeodesie('ENTREE_INVALIDE', "axe : 'lat' ou 'lon' attendu.")
  if (!Number.isInteger(decimales) || decimales < 0 || decimales > 6) {
    throw new ErreurGeodesie('ENTREE_INVALIDE', 'decimales : entier de 0 à 6 attendu.')
  }
  const limite = axe === 'lat' ? 90 : 180
  if (Math.abs(valeur) > limite) {
    throw new ErreurGeodesie('ENTREE_INVALIDE', `${axe === 'lat' ? 'Latitude' : 'Longitude'} hors de ±${limite}° : ${valeur}.`)
  }
  const unite = 10 ** decimales
  // Arithmétique entière : l'arrondi des secondes se propage proprement aux minutes et aux degrés.
  const n = Math.round(Math.abs(valeur) * 3600 * unite)
  const deg = Math.floor(n / (3600 * unite))
  const reste = n - deg * 3600 * unite
  const min = Math.floor(reste / (60 * unite))
  const sec = ((reste - min * 60 * unite) / unite).toFixed(decimales).padStart(decimales ? 3 + decimales : 2, '0')
  const negatif = valeur < 0 && n > 0
  const lettre = axe === 'lat' ? (negatif ? 'S' : 'N') : negatif ? 'W' : 'E'
  const signe = !hemisphere && negatif ? '-' : ''
  return `${signe}${deg}°${String(min).padStart(2, '0')}'${sec}"${hemisphere ? lettre : ''}`
}

/** Formate une position : `33°18'00.00"N 5°24'00.00"W`. */
export const formaterPosition = ({ lon, lat }, options) => `${formaterDms(lat, 'lat', options)} ${formaterDms(lon, 'lon', options)}`

const erreurDms = (texte, raison) => new ErreurGeodesie('DMS_INVALIDE', `Angle illisible « ${texte} » : ${raison}.`)

/**
 * Lit un angle en degrés décimaux. Formes acceptées : `33°18'00"N`, `5 24 0 W`, `-5°24'`, `N33 18 0`, `33.3`, `33,3 N`.
 * Lettres : N, S, E, W, et O (ouest, usage français). Une lettre S, W ou O donne un angle négatif ;
 * une lettre combinée à un signe « - » est refusée.
 * @param {string} texte
 * @param {'lat'|'lon'} [axe] si donné, contrôle la lettre et l'amplitude
 */
export const lireDms = (texte, axe) => {
  if (typeof texte !== 'string' || !texte.trim()) throw erreurDms(String(texte), 'texte non vide attendu')
  let t = texte.trim().toUpperCase()
  const lettres = t.match(/[A-Z]/g) ?? []
  if (lettres.length > 1 || (lettres.length === 1 && !'NSEWO'.includes(lettres[0]))) {
    throw erreurDms(texte, 'une seule lettre N, S, E, W ou O est admise')
  }
  const lettre = lettres[0]
  t = t.replace(/[A-Z]/g, ' ').replace(/[°º˚]/g, ' ').replace(/''|[′’'″”"]/g, ' ').replace(/,/g, '.').trim()
  const negatifSigne = t.startsWith('-')
  t = t.replace(/^[+-]/, '').trim()
  const morceaux = t.split(/\s+/)
  if (!t || morceaux.length > 3 || !morceaux.every(m => /^\d+(\.\d+)?$|^\.\d+$/.test(m))) {
    throw erreurDms(texte, 'format attendu degrés [minutes [secondes]] avec une lettre ou un signe')
  }
  const [d, m = 0, s = 0] = morceaux.map(Number)
  if (morceaux.length > 1 && !Number.isInteger(d)) throw erreurDms(texte, 'degrés entiers attendus quand les minutes sont données')
  if (morceaux.length > 2 && !Number.isInteger(m)) throw erreurDms(texte, 'minutes entières attendues quand les secondes sont données')
  if (m >= 60 || s >= 60) throw erreurDms(texte, 'minutes et secondes doivent être inférieures à 60')
  if (negatifSigne && lettre) throw erreurDms(texte, 'signe « - » et lettre combinés')
  if (axe === 'lat' && lettre && !'NS'.includes(lettre)) throw erreurDms(texte, 'une latitude porte N ou S')
  if (axe === 'lon' && lettre && !'EWO'.includes(lettre)) throw erreurDms(texte, 'une longitude porte E, W ou O')
  const valeur = d + m / 60 + s / 3600
  const limite = axe === 'lat' ? 90 : axe === 'lon' ? 180 : Infinity
  if (valeur > limite) throw erreurDms(texte, `amplitude supérieure à ${limite}°`)
  return negatifSigne || (lettre && 'SWO'.includes(lettre)) ? -valeur : valeur
}
