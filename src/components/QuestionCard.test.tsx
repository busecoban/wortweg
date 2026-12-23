import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { createQuestion } from '../logic/question'
import { makeRandom, makeWord } from '../logic/testData'
import type { QuestionType } from '../types'
import { stubSpeech } from '../speechStub'
import { QuestionCard } from './QuestionCard'

const house = makeWord('haus', {
  de: 'Haus',
  article: 'das',
  plural: 'Häuser',
  pos: 'noun',
  tr: 'ev',
  sentence: 'Das ___ hat einen Garten.',
  sentenceTr: 'Evin bir bahçesi var.',
})
const lake = makeWord('see-der', { de: 'See', article: 'der', pos: 'noun', tr: 'göl' })
const sea = makeWord('see-die', { de: 'See', article: 'die', pos: 'noun', tr: 'deniz' })
const door = makeWord('tuer', { de: 'Tür', article: 'die', pos: 'noun', tr: 'kapı' })
const words = [house, lake, sea, door]

function renderQuestion(type: QuestionType, word = house) {
  const onAnswer = vi.fn()
  const onNext = vi.fn()
  render(
    <QuestionCard
      question={createQuestion(word, type, words, makeRandom())}
      onAnswer={onAnswer}
      onNext={onNext}
    />,
  )
  return { onAnswer, onNext }
}

const getOption = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const getWrongOption = () =>
  screen.getAllByRole('button').find((button) => !/^(ev|das|Haus)$/.test(button.textContent.trim()))!

describe('question', () => {
  test('about the meaning shows the word with its coloured article', () => {
    renderQuestion('meaning')

    expect(screen.getByText('Anlamını seç')).toBeInTheDocument()
    expect(screen.getByRole('heading')).toHaveTextContent('das Haus')
    expect(screen.getByText('das')).toHaveClass('article-das')
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(getOption('ev')).toBeInTheDocument()
  })

  test('about the article hides the article and offers all three in colour', () => {
    renderQuestion('article')

    expect(screen.getByText('Artikeli seç')).toBeInTheDocument()
    expect(screen.getByRole('heading').textContent).toBe('Haus')
    for (const article of ['der', 'die', 'das']) {
      expect(screen.getByText(article)).toHaveClass(`article-${article}`)
    }
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  test('about the article of a homograph shows its meaning', () => {
    renderQuestion('article', lake)

    expect(screen.getByText('göl')).toBeInTheDocument()
  })

  test('about a sentence shows the gap but not the translation', () => {
    renderQuestion('sentence')

    expect(screen.getByText('Eksik kelimeyi seç')).toBeInTheDocument()
    expect(screen.getByRole('heading')).toHaveTextContent('Das hat einen Garten.')
    expect(screen.getByRole('img', { name: 'boşluk' })).toBeInTheDocument()
    expect(getOption('Haus')).toBeInTheDocument()
    expect(screen.queryByText(house.sentenceTr)).not.toBeInTheDocument()
  })
})

describe('answer', () => {
  test('that is correct is confirmed and reported', () => {
    const { onAnswer } = renderQuestion('meaning')

    fireEvent.click(getOption('ev'))

    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true)
    expect(screen.getByRole('status')).toHaveTextContent('Doğru')
    expect(getOption('ev')).toHaveAccessibleName('ev Doğru cevap')
    expect(screen.queryByRole('img', { name: 'Senin cevabın' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Yarın/)).not.toBeInTheDocument()
  })

  test.each<QuestionType>(['meaning', 'article', 'sentence'])(
    'that is wrong shows the correct %s option',
    (type) => {
      const { onAnswer } = renderQuestion(type)
      const wrongOption = getWrongOption()

      fireEvent.click(wrongOption)

      expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false)
      expect(screen.getByRole('status')).toHaveTextContent('Yanlış')
      expect(wrongOption).toHaveAccessibleName(/Senin cevabın$/)
      expect(wrongOption).toHaveClass('option-wrong')
      expect(screen.getByRole('button', { name: /Doğru cevap$/ })).toHaveClass('option-correct')
      expect(screen.getAllByRole('img', { name: 'Doğru cevap' })).toHaveLength(1)
      expect(screen.getByText(/Yarın tekrar gelecek/)).toBeInTheDocument()
    },
  )

  test('counts only the first selected option', () => {
    const { onAnswer } = renderQuestion('meaning')

    fireEvent.click(getWrongOption())
    fireEvent.click(getOption('ev'))

    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false)
    expect(screen.getByRole('status')).toHaveTextContent('Yanlış')
  })

  test('is followed by the full card and the next button', () => {
    const { onNext } = renderQuestion('article')
    expect(screen.queryByRole('button', { name: 'Devam' })).not.toBeInTheDocument()

    fireEvent.click(getOption('das'))

    const card = screen.getByRole('status')
    expect(card).toHaveTextContent('das Haus · die Häuser')
    expect(card).toHaveTextContent('ev')
    expect(card).toHaveTextContent('Das Haus hat einen Garten.')
    expect(card).toHaveTextContent('Evin bir bahçesi var.')

    const nextButton = screen.getByRole('button', { name: 'Devam' })
    expect(nextButton).toHaveFocus()
    fireEvent.click(nextButton)
    expect(onNext).toHaveBeenCalledOnce()
  })
})

describe('reading aloud', () => {
  afterEach(() => vi.unstubAllGlobals())

  const renderCard = (type: QuestionType, readAloud: boolean) =>
    render(
      <QuestionCard
        question={createQuestion(house, type, words, makeRandom())}
        readAloud={readAloud}
        onAnswer={vi.fn()}
        onNext={vi.fn()}
      />,
    )
  const answerAny = () => fireEvent.click(screen.getAllByRole('button')[0])

  test('speaks the word of a meaning question when it opens', () => {
    const speech = stubSpeech()

    renderCard('meaning', true)

    expect(speech.spoken()).toEqual(['das Haus'])
  })

  test.each<QuestionType>(['article', 'sentence'])(
    'speaks only after the answer of a %s question',
    (type) => {
      const speech = stubSpeech()

      renderCard(type, true)
      expect(speech.spoken()).toEqual([])
      answerAny()

      expect(speech.spoken()).toEqual(['das Haus'])
    },
  )

  test('stays silent when the setting is off', () => {
    const speech = stubSpeech()

    renderCard('meaning', false)
    answerAny()

    expect(speech.spoken()).toEqual([])
  })
})

describe('a reverse question', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('shows the meaning, German options with articles and speaks only after the answer', () => {
    const speech = stubSpeech()
    render(
      <QuestionCard
        question={createQuestion(house, 'reverse', words, makeRandom())}
        readAloud
        onAnswer={vi.fn()}
        onNext={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: house.tr })).toBeInTheDocument()
    expect(speech.spoken()).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'das Haus' }))

    expect(speech.spoken()).toEqual(['das Haus'])
  })
})
