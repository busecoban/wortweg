import { useEffect, useRef, useState } from 'react'
import { INTERVALS } from '../logic/scheduler'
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
