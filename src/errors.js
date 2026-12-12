/** Error thrown by the library. `code` is stable and meant for programmatic handling. */
export class GeodesyError extends Error {
  /**
   * @param {'INVALID_INPUT'|'OUTSIDE_MOROCCO'|'UNKNOWN_ZONE'|'INVALID_DMS'} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message)
    this.name = 'GeodesyError'
    this.code = code
  }
}

export const finiteNumber = (value, name) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new GeodesyError('INVALID_INPUT', `${name}: a finite number is expected (received: ${String(value)}).`)
  }
  return value
}
