import { shuffle, type Random } from './distractors'
import type { GrammarData, GrammarQuestion, GrammarTopic } from './grammar'

/** Best first-try score by topic id. */
export type GrammarScores = Record<string, number>

export function getTopics({ levels }: GrammarData): GrammarTopic[] {
  return levels.flatMap((level) => level.units.flatMap((unit) => unit.topics))
}

/** The first topic without a score; `null` when all are done. */
export function getNextTopic(data: GrammarData, scores: GrammarScores): GrammarTopic | null {
  return getTopics(data).find((topic) => scores[topic.id] === undefined) ?? null
}

export interface Round {
  /** The questions still to ask, the current one first. */
  queue: GrammarQuestion[]
  total: number
  /** Questions answered wrong at least once. */
  wrong: GrammarQuestion[]
}

export function createRound(questions: GrammarQuestion[]): Round {
  return { queue: questions, total: questions.length, wrong: [] }
}

/** A wrong answer brings the question back at the end. */
export function answerRound({ queue, total, wrong }: Round, correct: boolean): Round {
  const [current, ...rest] = queue
  if (correct) return { queue: rest, total, wrong }
  return {
    queue: [...rest, current],
    total,
    wrong: wrong.includes(current) ? wrong : [...wrong, current],
  }
}

export function getScore({ total, wrong }: Round): number {
  return total - wrong.length
}

export function addScore(scores: GrammarScores, topicId: string, score: number): GrammarScores {
  return { ...scores, [topicId]: Math.max(score, scores[topicId] ?? 0) }
}

export function shuffleOptions({ options, answer }: GrammarQuestion, random: Random) {
  return shuffle(
    options.map((label, index) => ({ label, correct: index === answer })),
    random,
  )
}
