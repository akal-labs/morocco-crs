/** Erreur levée par la bibliothèque. `code` est stable et exploitable par programme. */
export class ErreurGeodesie extends Error {
  /**
   * @param {'ENTREE_INVALIDE'|'HORS_MAROC'|'ZONE_INCONNUE'|'DMS_INVALIDE'} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message)
    this.name = 'ErreurGeodesie'
    this.code = code
  }
}

export const nombreFini = (valeur, nom) => {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) {
    throw new ErreurGeodesie('ENTREE_INVALIDE', `${nom} : un nombre fini est attendu (reçu : ${String(valeur)}).`)
  }
  return valeur
}
