import { useEffect, useRef, useState } from 'react'
import { INTERVALS } from '../logic/scheduler'
import type { Level } from '../types'
import { fillSegments, Segments } from './Segments'

/** Three pages of introduction and the choice of the start. */
const PAGE_COUNT = 4

interface OnboardingProps {
  newPerDay: number
  /** Called when a level to start at was chosen, or without one if it was skipped. */
  onDone: (level?: Level) => void
  onTest: () => void
  /** Opens on the last page, as after closing the test. */
  atStart?: boolean
}

/** Short introduction on the first launch. */
export function Onboarding({ newPerDay, onDone, onTest, atStart }: OnboardingProps) {
  const [index, setIndex] = useState(atStart ? PAGE_COUNT - 1 : 0)
  const heading = useRef<HTMLHeadingElement>(null)

  const pages = [
    {
      title: `Her gün ${newPerDay} yeni kelime gelir`,
      text: 'Sayıyı Ayarlar’dan değiştirebilirsin. Zaten bildiğin kelimeyi atlayabilirsin. Tekrar zamanı gelen kelimeler buna ek olarak sorulur.',
      picture: <p className="big-number">{newPerDay}</p>,
    },
    {
      title: 'Doğru bildikçe aralıklar uzar',
      text: 'Kelimeler beş Leitner kutusunda ilerler: doğru bildiğin giderek daha seyrek sorulur, bilemediğin ertesi gün tekrar gelir.',
      picture: (
        <ul className="intervals" aria-label="Tekrar aralıkları">
          {Object.values(INTERVALS).map((days) => (
            <li key={days} className="panel">
              {days} gün
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: 'Konular sırayla gelir',
      text: 'Kelimeler konulara göre setlerde ve yeni kelimeler bu sırayla gelir. Bütün setler açık; hepsine Rota’dan bakabilirsin.',
      picture: <Segments large segments={fillSegments(10, 10)} label="Bir setteki bütün kelimeler" />,
    },
  ]
  const starts = [
    {
      title: 'En baştan (A1–A2)',
      note: 'Almancaya yeni başlıyorsan. İlk setler A1 temelidir.',
      choose: () => onDone('A1–A2'),
    },
    {
      title: 'Seviye testi',
      note: '30 soru, birkaç dakika. Bildiğin yeri atlar.',
      choose: onTest,
    },
    {
      title: 'B1 baştan',
      note: 'A1–A2 kelimelerini biliyorsan. A1–A2 setleri Rota’da açık kalır.',
      choose: () => onDone('B1'),
    },
  ]
  const isLast = index === PAGE_COUNT - 1
  const { title, text, picture } = isLast
    ? { title: 'Nereden başlayalım?', text: 'Sonra Ayarlar’dan değiştirebilirsin.', picture: null }
    : pages[index]

  // A new page is read from its title.
  useEffect(() => heading.current?.focus(), [index])

  return (
    <main>
      <div className="onboarding-header">
        <span>
          {index + 1} / {PAGE_COUNT}
        </span>
        {!isLast && (
          <button type="button" className="text-button" onClick={() => onDone()}>
            Atla
          </button>
        )}
      </div>

      <div className="onboarding-page">
        {picture && <div className="onboarding-picture">{picture}</div>}
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p>{text}</p>
      </div>

      {isLast ? (
        <div className="deck-list">
          {starts.map((start) => (
            <button key={start.title} type="button" className="deck" onClick={start.choose}>
              <span className="deck-title">{start.title}</span>{' '}
              <span className="deck-note">{start.note}</span>
            </button>
          ))}
        </div>
      ) : (
        <button
          // A new button for each page, so that a double tap or key repeat does not skip pages.
          key={index}
          type="button"
          className="primary-button push-down"
          onClick={() => setIndex(index + 1)}
        >
          İleri
        </button>
      )}
    </main>
  )
}
