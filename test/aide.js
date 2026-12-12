import { readFileSync } from 'node:fs'

export { metres } from '../bench/distance.mjs'
export const fixture = JSON.parse(readFileSync(new URL('./fixtures/cs2cs.json', import.meta.url), 'utf8'))
