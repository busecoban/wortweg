import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { Navigation, type Screen } from './components/Navigation'
import { Onboarding } from './components/Onboarding'
import { RouteScreen } from './components/RouteScreen'
import { SessionScreen } from './components/SessionScreen'
import { SettingsScreen } from './components/SettingsScreen'
import { vocabulary as allWords } from './data/vocabulary'
import { applyAnswer } from './logic/answer'
import { allowMoreNewWords } from './logic/session'
import { loadData, requestPersistentStorage, saveData, type StoredData } from './storage'
import type { Vocabulary, Word } from './types'
import { useAppUpdate } from './useAppUpdate'
import { useToday } from './useToday'

export function App({ vocabulary = allWords }: { vocabulary?: Vocabulary }) {
  const today = useToday()
  const [data, setData] = useState(() => loadData(today))
  const [isSaved, setIsSaved] = useState(true)
  const [screen, setScreen] = useState<Screen>('home')
  const [isSessionOpen, setIsSessionOpen] = useState(false)
  const [isBackFromSession, setIsBackFromSession] = useState(false)

  // An update reloads the page. That must not interrupt a session or an import, or delete
  // answers that could not be saved.
  useAppUpdate(screen === 'home' && !isSessionOpen && isSaved)

  // Another tab saved an answer. Without its data, the next save here would delete that answer.
  useEffect(() => {
    const reload = () => setData(loadData(today))
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [today])

  // Someone who already has progress knows the app, for example after an update or an import.
  const isFirstLaunch = !data.settings.onboardingSeen && Object.keys(data.progress).length === 0

  function finishOnboarding() {
    changeData({ ...data, settings: { ...data.settings, onboardingSeen: true } })
    // The same as after a session: the focused button is gone.
    setIsBackFromSession(true)
  }

  function startSession() {
    setIsSessionOpen(true)
    void requestPersistentStorage()
  }

  function startExtraSession() {
    changeData({ ...data, daily: allowMoreNewWords(data.daily, today) })
    startSession()
  }

  function closeSession() {
    setIsSessionOpen(false)
    setIsBackFromSession(true)
  }

  function changeScreen(newScreen: Screen) {
    setScreen(newScreen)
    setIsBackFromSession(false)
  }

  /** Returns whether the new data was saved. */
  function changeData(newData: StoredData): boolean {
    const wasSaved = saveData(newData)
    setData(newData)
    setIsSaved(wasSaved)
    return wasSaved
  }

  function saveAnswer(word: Word, correct: boolean) {
    changeData(applyAnswer(data, { word, correct, today }))
  }

  return (
    <div className="app">
      {!isSaved && (
        <p className="save-error" role="alert">
          İlerlemen kaydedilemedi. Cihazda yer kalmamış ya da tarayıcı kaydetmeyi engelliyor
          olabilir. Uygulamayı kapatırsan son değişikliklerin kaybolur.
        </p>
      )}

      {isFirstLaunch ? (
        <Onboarding newPerDay={data.settings.newPerDay} onDone={finishOnboarding} />
      ) : isSessionOpen ? (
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
              onStartExtra={startExtraSession}
            />
          )}
          {screen === 'route' && (
            <RouteScreen vocabulary={vocabulary} progress={data.progress} />
          )}
          {screen === 'settings' && (
            <SettingsScreen data={data} today={today} onChange={changeData} />
          )}
          <Navigation screen={screen} onChange={changeScreen} />
        </>
      )}
    </div>
  )
}
