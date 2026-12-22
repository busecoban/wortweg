import type { WordProgress } from '../types'
import { KNOWN_BOX } from './session'

export type Stage = 'new' | 'learning' | 'known' | 'learned'

/** How well a word is known. */
export function getStage(entry: WordProgress | undefined): Stage {
  if (!entry) return 'new'
  if (entry.learned) return 'learned'
  return entry.box >= KNOWN_BOX ? 'known' : 'learning'
}

/** A word that was answered wrong at least once and is not learned yet. */
export function isHard(entry: WordProgress): boolean {
  return entry.wrongCount > 0 && !entry.learned
}

export const STAGE_NAMES: Record<Stage, string> = {
  new: 'Yeni',
  learning: 'Öğreniliyor',
  known: 'İyi bilinen',
  learned: 'Öğrenildi',
}
