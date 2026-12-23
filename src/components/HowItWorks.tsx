import { useEffect, useRef } from 'react'
import { INTERVALS } from '../logic/scheduler'
import { BACKLOG_LIMIT } from '../logic/session'

/** The names the app uses for how well a word is known. */
const STAGES = [
  ['Yeni', 'Henüz hiç sorulmadı.'],
  ['Öğreniliyor', 'Kutu 1 ve 2. Türkçe anlamını seçersin.'],
  [
    'İyi bilinen',
    'Kutu 3, 4 ve 5. Artık artikeli, çoğulu, cümledeki boşluk ya da Türkçesinden Almancası sorulur.',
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
        <h2 className="settings-title">Yeni bir kelime</h2>
        <p>
          İlk gün anlamından sonra artikeli (isimlerde) ve cümlesi de sorulur. Hepsini hatasız
          bilirsen kelime doğrudan Kutu 3’e geçer.
        </p>
        <p>
          Kelimeyi zaten biliyorsan, doğru cevaptan sonra “Bunu zaten biliyorum” de. Kelime Kutu
          4’e geçer ve 1 hafta sonra bir kez kontrol edilir. Orada yanlış yaparsan Kutu 1’e döner.
        </p>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Ne zaman tekrar sorulur?</h2>
        <p>
          Kelimeyi doğru bildikçe üst kutuya geçer ve ara uzar. Kutuların aralıkları{' '}
          {INTERVALS[1]}, {INTERVALS[2]}, {INTERVALS[3]}, {INTERVALS[4]} ve {INTERVALS[5]} gündür.
          Kutu 5’ten sonraki doğru cevapla kelime öğrenilmiş olur.
        </p>
        <p>
          Bilemezsen kelime ertesi gün geri gelir ve kutusu değişmez, ama yanlıştan sonraki ilk
          doğru cevap kelimeyi ileri de taşımaz. Tek istisna, zaten bildiğini söylediğin kelimenin
          kontrolü.
        </p>
        <p>
          Kutu 5’te bilemediğin kelimeyi, doğru bildikten {INTERVALS[5]} gün sonra bir kez daha
          sorarız.
        </p>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Bir günde ne var?</h2>
        <p>
          Bugünün işi, zamanı gelen tekrarlar ve günlük yeni kelimelerdir. Daha fazlasını
          istersen Rota’da bir sete girip yeni kelimelerini öğrenebilirsin.
        </p>
        <p>
          Önceki günlerden {BACKLOG_LIMIT}’dan fazla tekrar biriktiyse o gün yeni kelime gelmez.
        </p>
      </section>

      <section className="panel help-panel">
        <h2 className="settings-title">Kelimeler hangi sırayla gelir?</h2>
        <p>
          Kelimeler konulara göre setlerde, en günlük konular önce. Bir setteki kelimeler
          bitince sıradaki sete geçilir. Bütün setlere Rota’dan bakabilirsin.
        </p>
      </section>

      <button type="button" className="secondary-button push-down" onClick={onClose}>
        Ayarlara dön
      </button>
    </main>
  )
}
