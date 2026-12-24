import { describe, expect, it } from 'vitest'
import type { GrammarData } from '../logic/grammar'
import grammarData from './grammar.json'

const { levels }: GrammarData = grammarData
const units = levels.flatMap((level) => level.units)
const topics = units.flatMap((unit) => unit.topics)

const balancedBold = (text: string) => (text.match(/\*\*/g) ?? []).length % 2 === 0

describe('grammar.json', () => {
  it('has 12 units with 33 topics for A1', () => {
    const a1 = levels.find((level) => level.id === 'A1')!
    expect(a1.units).toHaveLength(12)
    expect(a1.units.flatMap((unit) => unit.topics)).toHaveLength(33)
  })

  it('uses every id once', () => {
    const ids = [...units, ...topics].map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('asks no question twice in a topic', () => {
    for (const topic of topics) {
      const keys = topic.questions.map((item) => `${item.question}|${[...item.options].sort().join('|')}`)
      expect(new Set(keys).size, topic.titleTr).toBe(keys.length)
    }
  })

  it.each(topics.map((topic) => [topic.titleTr, topic] as const))('is complete: %s', (_, topic) => {
    expect(topic.title.trim()).not.toBe('')
    expect(topic.rule.length).toBeGreaterThan(0)
    for (const line of topic.rule) {
      expect(line.trim()).not.toBe('')
      expect(balancedBold(line)).toBe(true)
    }
    expect(topic.table.rows.length).toBeGreaterThan(1)
    for (const row of topic.table.rows) expect(row).toHaveLength(topic.table.head.length)
    expect(topic.examples).toHaveLength(3)
    for (const example of topic.examples) {
      expect(example.de.trim()).not.toBe('')
      expect(example.tr.trim()).not.toBe('')
      expect(balancedBold(example.de)).toBe(true)
    }
    expect(topic.questions).toHaveLength(10)
  })

  it.each(topics.map((topic) => [topic.titleTr, topic] as const))('has valid questions: %s', (_, topic) => {
    for (const item of topic.questions) {
      expect(item.options).toHaveLength(3)
      expect(new Set(item.options).size, item.question).toBe(3)
      expect([0, 1, 2]).toContain(item.answer)
      expect(item.why.trim()).not.toBe('')
      expect(item.sentence?.trim(), item.question).toBeTruthy()
      expect(item.sentence).not.toContain('___')
      const gaps = item.question.split('___')
      if (gaps.length === 1) continue
      const answer = item.options[item.answer]
      const fills = gaps.length === 2 ? [answer] : answer.split(', ')
      expect(fills, item.question).toHaveLength(gaps.length - 1)
      expect(item.sentence).toBe(gaps.map((text, i) => text + (fills[i] ?? '')).join(''))
    }
  })
})
