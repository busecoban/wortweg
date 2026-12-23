import { useEffect, useRef } from 'react'

const CONTACT = 'https://github.com/busecoban/wortweg/issues'

const SECTIONS = [
  ['Giriş yapmazsan', 'Hiçbir veri cihazından çıkmaz. Her şey bu cihazda saklanır.'],
  [
    'Giriş yaparsan',
    'Kelime ilerlemen, ayarların ve çalıştığın günler Google Firebase’de, hesabına bağlı saklanır. Adın ve e-postan sadece giriş için kullanılır.',
  ],
  ['Kim görebilir', 'Uygulamada sadece sen. Başka bir kullanıcı senin verini okuyamaz.'],
  ['Silmek', 'Ayarlar → Hesabı sil. Hesap ve saklanan ilerleme silinir.'],
]

export function Privacy({ onClose }: { onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Gizlilik
        </h1>
      </header>
      {SECTIONS.map(([title, text]) => (
        <section key={title} className="panel help-panel">
          <h2 className="settings-title">{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <section className="panel help-panel">
        <h2 className="settings-title">İletişim</h2>
        <p>
          Sorun ya da verinle ilgili bir isteğin varsa{' '}
          <a href={CONTACT} target="_blank" rel="noreferrer">
            projenin GitHub sayfasından
          </a>{' '}
          yazabilirsin.
        </p>
      </section>
      <button type="button" className="secondary-button push-down" onClick={onClose}>
        Ayarlara dön
      </button>
    </main>
  )
}
