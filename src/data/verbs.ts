import type { Verb } from '../logic/conjugate'
import data from './verbs.json'

/** The verb data by word id. */
export const verbs = data as unknown as Record<string, Verb>
