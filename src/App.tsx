import { useEffect, useState } from 'react'
import { HomeScreen } from './components/HomeScreen'
import { LevelDone } from './components/LevelDone'
import { Navigation, type Screen } from './components/Navigation'
import { Onboarding } from './components/Onboarding'
import { PracticeScreen } from './components/PracticeScreen'
import { PracticeSession } from './components/PracticeSession'
import { RouteScreen } from './components/RouteScreen'
import { SessionScreen } from './components/SessionScreen'
import { SetScreen } from './components/SetScreen'
import { SettingsScreen } from './components/SettingsScreen'
import { WordsScreen } from './components/WordsScreen'
import { vocabulary as allWords } from './data/vocabulary'
import { applyAnswer, applySkip, undoSkip } from './logic/answer'
import { getSessionDay } from './logic/dates'
import { getLevelProgress, getLevels } from './logic/levels'
import { countOpenCards } from './logic/session'
import { addStudiedDay } from './logic/week'
import {
  createData,
  loadData,
  requestPersistentStorage,
  saveData,
  type StoredData,
} from './storage'
import type { LocalDate, PracticeMode, QuestionType, Vocabulary, Word } from './types'
import { useAppUpdate } from './useAppUpdate'
import { useToday } from './useToday'

export function App({ vocabulary = allWords }: { vocabulary?: Vocabulary }) {
  const today = useToday()
  const [data, setData] = useState(() => loadData(today))
  const [isSaved, setIsSaved] = useState(true)
  const [screen, setScreen] = useState<Screen>('home')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  /** The set whose page is open on the route tab, and the one that was open before. */
  const [openSetId, setOpenSetId] = useState<string | null>(null)
  const [closedSetId, setClosedSetId] = useState<string | null>(null)
  /** The running session: the day it started and, if it is not the daily task, its words. */
  const [session, setSession] = useState<{ startDay: LocalDate; extraWords?: Word[] } | null>(null)
  /** The practice round that is running. */
  const [practice, setPractice] = useState<{ mode: PracticeMode; setId?: string } | null>(null)
  const [practiceRound, setPracticeRound] = useState(1)
  // The focused button is gone after a session, so the focus moves to the heading.
  const [focusHeading, setFocusHeading] = useState(false)

  /** The day that cards and answers count for. */
  const sessionDay = session ? getSessionDay(session.startDay, new Date()) : today

  // An update reloads the page. That must not interrupt a session or an import, or delete
  // answers that could not be saved.
  useAppUpdate(screen === 'home' && !session && !isSettingsOpen && isSaved)

  // Another tab saved an answer. Without its data, the next save here would delete that answer.
  useEffect(() => {
    const reload = () => setData(loadData(sessionDay))
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [sessionDay])

  // Someone who already has progress knows the app, for example after an update or an import.
  const isFirstLaunch = !data.settings.onboardingSeen && Object.keys(data.progress).length === 0

  // Once, after the session or the import that finished A1–A2.
  const firstLevel = getLevelProgress('A1–A2', vocabulary, data.progress)
  const isFirstLevelDone =
    !data.settings.levelDoneShown &&
    getLevels(vocabulary).length > 1 &&
    firstLevel.seen === firstLevel.total

  function finishOnboarding() {
    changeData({ ...data, settings: { ...data.settings, onboardingSeen: true } })
    // The same as after a session: the focused button is gone.
    setFocusHeading(true)
  }

  function startSession(extraWords?: Word[]) {
    setSession({ startDay: today, extraWords })
    void requestPersistentStorage()
  }

  function closeSession() {
    setSession(null)
    setFocusHeading(true)
  }

  function closePractice() {
    setPractice(null)
    setFocusHeading(true)
  }

  function changeScreen(newScreen: Screen) {
    setScreen(newScreen)
    setOpenSetId(null)
    setClosedSetId(null)
    setFocusHeading(false)
  }

  function openSettings() {
    setIsSettingsOpen(true)
  }

  function closeSettings() {
    setIsSettingsOpen(false)
    setFocusHeading(true)
  }

  /** A fresh start, which begins with the introduction again. */
  function resetProgress() {
    changeData(createData(today))
    setIsSettingsOpen(false)
    changeScreen('home')
  }

  /** Returns whether the new data was saved. */
  function changeData(newData: StoredData): boolean {
    const wasSaved = saveData(newData)
    setData(newData)
    setIsSaved(wasSaved)
    return wasSaved
  }

  // Asked again for each answer: midnight can pass without a new render.
  const getAnswerDay = () => (session ? getSessionDay(session.startDay, new Date()) : today)

  function saveAnswer(word: Word, correct: boolean, type: QuestionType) {
    const extra = session?.extraWords !== undefined
    const day = getAnswerDay()
    changeData(addStudiedDay(applyAnswer(data, { word, correct, today: day, extra, type }), day))
  }

  function skipWord(word: Word) {
    changeData(applySkip(data, word, getAnswerDay()))
    return data.progress[word.id]
  }

  const openSet = screen === 'route' && vocabulary.sets.find(({ id }) => id === openSetId)

  function renderTab() {
    const common = { vocabulary, focusHeading, onSettings: openSettings }
    if (screen === 'home') {
      return <HomeScreen {...common} data={data} today={today} onStart={() => startSession()} />
    }
    if (screen === 'practice') {
      return (
        <PracticeScreen
          {...common}
          data={data}
          today={today}
          onStart={(mode) => setPractice({ mode })}
        />
      )
    }
    if (screen === 'words') {
      return <WordsScreen {...common} progress={data.progress} today={today} />
    }
    if (openSet) {
      return (
        <SetScreen
          key={openSet.id}
          set={openSet}
          vocabulary={vocabulary}
          data={data}
          today={today}
          onLearn={startSession}
          onPractise={() => setPractice({ mode: 'mixed', setId: openSet.id })}
          onClose={() => {
            setClosedSetId(openSet.id)
            setOpenSetId(null)
          }}
          onSettings={openSettings}
        />
      )
    }
    return (
      <RouteScreen
        {...common}
        progress={data.progress}
        closedSetId={closedSetId}
        onOpenSet={setOpenSetId}
      />
    )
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
          onSkip={skipWord}
          onUndoSkip={(word, previous) => changeData(undoSkip(data, word, previous))}
          onClose={closeSession}
        />
      ) : practice ? (
        <PracticeSession
          key={practiceRound}
          {...practice}
          vocabulary={vocabulary}
          progress={data.progress}
          readAloud={data.settings.readAloud}
          onClose={closePractice}
          onRestart={() => setPracticeRound(practiceRound + 1)}
          onFinish={(correct, total) =>
            changeData(
              addStudiedDay(
                { ...data, lastPractice: { ...practice, date: today, correct, total } },
                today,
              ),
            )
          }
        />
      ) : isSettingsOpen ? (
        <SettingsScreen
          data={data}
          today={today}
          onChange={changeData}
          onReset={resetProgress}
          onClose={closeSettings}
        />
      ) : isFirstLevelDone ? (
        <LevelDone
          onClose={() => {
            changeData({ ...data, settings: { ...data.settings, levelDoneShown: true } })
            setFocusHeading(true)
          }}
        />
      ) : (
        <>
          {renderTab()}
          <Navigation
            screen={screen}
            onChange={changeScreen}
            openCards={countOpenCards({
              vocabulary,
              progress: data.progress,
              daily: data.daily,
              newPerDay: data.settings.newPerDay,
              today,
            })}
          />
        </>
      )}
    </div>
  )
}
