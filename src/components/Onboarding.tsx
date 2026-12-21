import { useEffect, useRef, useState } from 'react'
import { INTERVALS } from '../logic/scheduler'
import { UNLOCK_PERCENT } from '../logic/session'
import { fillSegments, Segments } from './Segments'

interface OnboardingProps {
  newPerDay: number
  /** Called when the introduction was finished or skipped. */
  onDone: () => void
}

/** Short introduction on the first launch. */
export function Onboarding({ newPerDay, onDone }: OnboardingProps) {
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)

  const pages = [
    {
      title: `Her gün ${newPerDay} yeni kelime gelir`,
      text: 'Sayıyı Ayarlar’dan değiştirebilirsin. Tekrar zamanı gelen kelimeler buna ek olarak sorulur.',
      picture: <p className="big-number">{newPerDay}</p>,
    },
    {
      title: 'Doğru bildikçe aralıklar uzar',
      text: 'Doğru bildiğin kelime giderek daha seyrek sorulur. Bilemediğin kelime ertesi gün tekrar gelir.',
      picture: (
        <ul className="intervals" aria-label="Tekrar aralıkları">
          {[INTERVALS[1], INTERVALS[2], INTERVALS[3], INTERVALS[4]].map((days) => (
            <li key={days} className="panel">
              {days} gün
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: 'Yeni setler açılır',
      text: `Kelimeler konulara göre setlerde. Bir setin en az %${UNLOCK_PERCENT}’ini iyi bilince sıradaki set açılır.`,
      picture: <Segments large segments={fillSegments(8, 10)} label="10 kelimeden 8 tanesi iyi biliniyor" />,
    },
  ]
  const { title, text, picture } = pages[index]
  const isLast = index === pages.length - 1

  // A new page is read from its title.
  useEffect(() => heading.current?.focus(), [index])

  return (
    <main>
      <div className="onboarding-header">
        <span>
          {index + 1} / {pages.length}
        </span>
        {!isLast && (
          <button type="button" className="text-button" onClick={onDone}>
            Atla
          </button>
        )}
      </div>

      <div className="onboarding-page">
        <div className="onboarding-picture">{picture}</div>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p>{text}</p>
      </div>

      <button
        // A new button for each page, so that a double tap or key repeat does not skip pages.
        key={index}
        type="button"
        className="primary-button push-down"
        onClick={isLast ? onDone : () => setIndex(index + 1)}
      >
        {isLast ? 'Başlayalım' : 'İleri'}
      </button>
    </main>
  )
}
