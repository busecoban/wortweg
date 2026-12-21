import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { Navigation, type Screen } from './components/Navigation'
import { SessionScreen } from './components/SessionScreen'
import { vocabulary as allWords } from './data/vocabulary'
import { applyAnswer } from './logic/answer'
import { loadData, requestPersistentStorage, saveData } from './storage'
import type { Vocabulary, Word } from './types'
import { useToday } from './useToday'

export function App({ vocabulary = allWords }: { vocabulary?: Vocabulary }) {
  const today = useToday()
  const [data, setData] = useState(() => loadData(today))
  const [isSaved, setIsSaved] = useState(true)
  const [screen, setScreen] = useState<Screen>('home')
  const [isSessionOpen, setIsSessionOpen] = useState(false)
  const [isBackFromSession, setIsBackFromSession] = useState(false)

  // Another tab saved an answer. Without its data, the next save here would delete that answer.
  useEffect(() => {
    const reload = () => setData(loadData(today))
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [today])

  function startSession() {
    setIsSessionOpen(true)
    void requestPersistentStorage()
  }

  function closeSession() {
    setIsSessionOpen(false)
    setIsBackFromSession(true)
  }

  function changeScreen(newScreen: Screen) {
    setScreen(newScreen)
    setIsBackFromSession(false)
  }

  function saveAnswer(word: Word, correct: boolean) {
    const newData = applyAnswer(data, { word, correct, today })
    setData(newData)
    setIsSaved(saveData(newData))
  }

  return (
    <div className="app">
      {!isSaved && (
        <p className="save-error" role="alert">
          İlerlemen kaydedilemedi. Cihazda yer kalmamış ya da tarayıcı kaydetmeyi engelliyor
          olabilir. Uygulamayı kapatırsan son cevapların kaybolur.
        </p>
      )}

      {isSessionOpen ? (
        <SessionScreen
          vocabulary={vocabulary}
          data={data}
          today={today}
          onAnswer={saveAnswer}
          onClose={closeSession}
        />
      ) : (
        <>
          {screen === 'home' && (
            <HomeScreen
              vocabulary={vocabulary}
              data={data}
              today={today}
              focusHeading={isBackFromSession}
              onStart={startSession}
            />
          )}
          {screen === 'route' && (
            <main>
              <h1 className="screen-title">Rota</h1>
            </main>
          )}
          {screen === 'settings' && (
            <main>
              <h1 className="screen-title">Ayarlar</h1>
            </main>
          )}
          <Navigation screen={screen} onChange={changeScreen} />
        </>
      )}
    </div>
  )
}
