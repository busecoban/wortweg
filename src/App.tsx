import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { Navigation, type Screen } from './components/Navigation'
import { Onboarding } from './components/Onboarding'
import { PracticeScreen } from './components/PracticeScreen'
import { PracticeSession } from './components/PracticeSession'
import { RouteScreen } from './components/RouteScreen'
import { SessionScreen } from './components/SessionScreen'
import { SettingsScreen } from './components/SettingsScreen'
import { vocabulary as allWords } from './data/vocabulary'
import { applyAnswer } from './logic/answer'
import { getSessionDay } from './logic/dates'
import { getUnseenWords } from './logic/session'
import { loadData, requestPersistentStorage, saveData, type StoredData } from './storage'
import type { LocalDate, QuestionType, Vocabulary, Word } from './types'
import { useAppUpdate } from './useAppUpdate'
import { useToday } from './useToday'

export function App({ vocabulary = allWords }: { vocabulary?: Vocabulary }) {
  const today = useToday()
  const [data, setData] = useState(() => loadData(today))
  const [isSaved, setIsSaved] = useState(true)
  const [screen, setScreen] = useState<Screen>('home')
  /** The running session: the day it started and, if it is not the daily task, its words. */
  const [session, setSession] = useState<{ startDay: LocalDate; extraWords?: Word[] } | null>(null)
  /** The practice mode that is running. */
  const [practiceType, setPracticeType] = useState<QuestionType | null>(null)
  const [practiceRound, setPracticeRound] = useState(1)
  // The focused button is gone after a session, so the focus moves to the heading.
  const [focusHeading, setFocusHeading] = useState(false)

  /** The day that cards and answers count for. */
  const sessionDay = session ? getSessionDay(session.startDay, new Date()) : today

  // An update reloads the page. That must not interrupt a session or an import, or delete
  // answers that could not be saved.
  useAppUpdate(screen === 'home' && !session && isSaved)

  // Another tab saved an answer. Without its data, the next save here would delete that answer.
  useEffect(() => {
    const reload = () => setData(loadData(sessionDay))
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [sessionDay])

  // Someone who already has progress knows the app, for example after an update or an import.
  const isFirstLaunch = !data.settings.onboardingSeen && Object.keys(data.progress).length === 0

  function finishOnboarding() {
    changeData({ ...data, settings: { ...data.settings, onboardingSeen: true } })
    // The same as after a session: the focused button is gone.
    setFocusHeading(true)
  }

  function startSession(extraWords?: Word[]) {
    setSession({ startDay: today, extraWords })
    void requestPersistentStorage()
  }

  function startExtraSession() {
    startSession(getUnseenWords(vocabulary, data.progress).slice(0, data.settings.newPerDay))
  }

  function closeSession() {
    setSession(null)
    setFocusHeading(true)
  }

  function closePractice() {
    setPracticeType(null)
    setFocusHeading(true)
  }

  function changeScreen(newScreen: Screen) {
    setScreen(newScreen)
    setFocusHeading(false)
  }

  /** Returns whether the new data was saved. */
  function changeData(newData: StoredData): boolean {
    const wasSaved = saveData(newData)
    setData(newData)
    setIsSaved(wasSaved)
    return wasSaved
  }

  function saveAnswer(word: Word, correct: boolean) {
    // Asked again here: midnight can pass without a new render.
    const day = session ? getSessionDay(session.startDay, new Date()) : today
    changeData(applyAnswer(data, { word, correct, today: day }))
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
      ) : session ? (
        <SessionScreen
          vocabulary={vocabulary}
          data={data}
          today={sessionDay}
          extraWords={session.extraWords}
          onAnswer={saveAnswer}
          onClose={closeSession}
        />
      ) : practiceType ? (
        <PracticeSession
          key={practiceRound}
          type={practiceType}
          vocabulary={vocabulary}
          progress={data.progress}
          onClose={closePractice}
          onRestart={() => setPracticeRound(practiceRound + 1)}
        />
      ) : (
        <>
          {screen === 'home' && (
            <HomeScreen
              vocabulary={vocabulary}
              data={data}
              today={today}
              focusHeading={focusHeading}
              onStart={() => startSession()}
            />
          )}
          {screen === 'practice' && (
            <PracticeScreen
              vocabulary={vocabulary}
              data={data}
              today={today}
              focusHeading={focusHeading}
              onStart={setPracticeType}
              onStartNewWords={startExtraSession}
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
