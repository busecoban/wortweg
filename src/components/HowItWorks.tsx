import { useEffect, useRef } from 'react'
import { INTERVALS } from '../logic/scheduler'
import { BACKLOG_LIMIT, UNLOCK_PERCENT } from '../logic/session'

/** The names the app uses for how well a word is known. The boxes behind them are not shown. */
const STAGES = [
  ['Yeni', 'Henüz hiç sorulmadı.'],
  ['Öğreniliyor', 'En az bir kez soruldu. Türkçe anlamını seçersin.'],
  [
    'İyi bilinen',
    'İki ayrı günde doğru bildin. Artık artikeli ya da cümledeki boşluk sorulur.',
  ],
  ['Öğrenildi', 'Bütün tekrarları geçti. Artık yalnızca pratikte çıkabilir.'],
]

export function HowItWorks({ onClose }: { onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Moves the focus, and the scroll position, to the top of the new page.
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Nasıl çalışır?
        </h1>
      </header>

      <section className="panel help-panel">
        <h2 className="settings-title">Bir kelimenin yolu</h2>
        <dl className="stages">
          {STAGES.map(([name, description]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Ne zaman tekrar sorulur?</h2>
        <p>
          Kelimeyi doğru bildikçe ara uzar: {INTERVALS[1]}, {INTERVALS[2]}, {INTERVALS[3]} ve{' '}
          {INTERVALS[4]} gün. Bundan sonraki doğru cevapla kelime öğrenilmiş olur.
        </p>
        <p>
          Bilemezsen kelime ertesi gün aynı soru tipiyle geri gelir. İlerlemen geriye gitmez, ama
          yanlıştan sonraki ilk doğru cevap kelimeyi ileri de taşımaz.
        </p>
        <p>
          Son tekrarda bilemediğin kelimeyi, doğru bildikten {INTERVALS[5]} gün sonra bir kez daha
          sorarız.
        </p>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Bir günde ne var?</h2>
        <p>
          Bugünün işi, zamanı gelen tekrarlar ve günlük yeni kelimelerdir. Bitince istersen
          Pratik sayfasından yeni kelime alabilirsin; onlar da sonraki günlerde tekrar gelir.
        </p>
        <p>
          Önceki günlerden {BACKLOG_LIMIT}’dan fazla tekrar biriktiyse o gün yeni kelime gelmez.
        </p>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Yeni set ne zaman açılır?</h2>
        <p>
          Son açılan setteki kelimelerin en az %{UNLOCK_PERCENT}’i iyi bilinen (ya da öğrenilmiş)
          olunca sıradaki set açılır.
        </p>
      </section>

      <button type="button" className="secondary-button push-down" onClick={onClose}>
        Ayarlara dön
      </button>
    </main>
  )
}
