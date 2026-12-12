/** Approximation locale en mètres sur WGS 84 ; utilisée aussi pour les très petits écarts en Merchich. */
export const metres = (lon1, lat1, lon2, lat2) => {
  const phi = ((lat1 + lat2) / 2) * (Math.PI / 180)
  const a = 6378137, e2 = 0.00669437999014
  const w = Math.sqrt(1 - e2 * Math.sin(phi) ** 2)
  const dy = ((lat2 - lat1) * Math.PI / 180) * a * (1 - e2) / w ** 3
  const dx = ((lon2 - lon1) * Math.PI / 180) * a * Math.cos(phi) / w
  return Math.hypot(dx, dy)
}
