import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AccountEmailContext } from './accountContext'
import { CardDeck } from './components/CardDeck'
import { ChooseProgress } from './components/ChooseProgress'
import { Grammar } from './components/Grammar'
import { HomeScreen } from './components/HomeScreen'
import { LevelDone } from './components/LevelDone'
import { Navigation, type Screen } from './components/Navigation'
import { Onboarding } from './components/Onboarding'
import { PlacementTest } from './components/PlacementTest'
import { PracticeScreen } from './components/PracticeScreen'
import { PracticeSession } from './components/PracticeSession'
import { RouteScreen, type RouteTab } from './components/RouteScreen'
import { SessionScreen } from './components/SessionScreen'
import { SetScreen } from './components/SetScreen'
import { SettingsScreen } from './components/SettingsScreen'
import { WordsScreen } from './components/WordsScreen'
import { vocabulary as allWords } from './data/vocabulary'
import { applyAnswer, applySkip, undoSkip } from './logic/answer'
import { firebaseConfig, isAppHost } from './firebaseConfig'
import { getSessionDay, toLocalDate } from './logic/dates'
import { addScore } from './logic/grammarRound'
import { getLevelProgress, getLevels } from './logic/levels'
import { applyPlacement, type Answer, type Placement } from './logic/placement'
import { countOpenCards } from './logic/session'
import { addStudiedDay } from './logic/week'
import {
  createData,
  loadData,
  requestPersistentStorage,
  saveData,
  STORAGE_KEY,
  type StoredData,
} from './storage'
import { createAccount, type Account, type AccountOptions } from './sync/account'
import type { CardFront, Level, LocalDate, PracticeMode, QuestionType, Vocabulary, Word } from './types'
import { useAppUpdate } from './useAppUpdate'
import { useToday } from './useToday'

const subscribeNothing = () => () => {}

/** Changes of the data are collected for this long before they are uploaded. */
const SYNC_DELAY = 2000

/** Firebase is loaded only when a user signs in or is signed in. */
const loadFirebase =
  firebaseConfig &&
  (isAppHost(location.hostname) || location.hostname === 'localhost') &&
  (async () => {
    const { createFirebaseCloud } = await import('./sync/firebaseCloud')
    return (cloud ??= createFirebaseCloud(firebaseConfig!))
  })
let cloud: Awaited<ReturnType<AccountOptions['loadCloud']>> | undefined

interface AppProps {
  vocabulary?: Vocabulary
  /** The server of the accounts; without one the app offers no sign-in. */
  loadCloud?: AccountOptions['loadCloud'] | null
}

export function App({ vocabulary = allWords, loadCloud = loadFirebase || null }: AppProps) {
  const today = useToday()
  const [data, setData] = useState(() => loadData(today))
  const [isSaved, setIsSaved] = useState(true)
  const [screen, setScreen] = useState<Screen>('home')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  /** The set whose page is open on the route tab, and the one that was open before. */
  const [openSetId, setOpenSetId] = useState<string | null>(null)
  const [closedSetId, setClosedSetId] = useState<string | null>(null)
  const [routeTab, setRouteTab] = useState<RouteTab>('words')
  const [closedTopicId, setClosedTopicId] = useState<string>()
  /** The running session: the day it started and, if it is not the daily task, its words. */
  const [session, setSession] = useState<{ startDay: LocalDate; extraWords?: Word[] } | null>(null)
  /** The practice round that is running. */
  const [practice, setPractice] = useState<{
    mode: PracticeMode
    setId?: string
    verbId?: string
    /** Asks every verb of the set, seen or not. */
    allVerbs?: boolean
  } | null>(null)
  const [practiceRound, setPracticeRound] = useState(1)
  /** The study cards that are open. */
  const [cards, setCards] = useState<Word[] | null>(null)
  /** The grammar pages that are open. */
  const [lesson, setLesson] = useState<{ topicId?: string; fromRoute?: boolean } | null>(null)
  /** The placement test is running; `closed` after it was left during the introduction. */
  const [test, setTest] = useState<'running' | 'closed' | null>(null)
  // The focused button is gone after a session, so the focus moves to the heading.
  const [focusHeading, setFocusHeading] = useState(false)

  const isIdle = useRef(true)
  const [account] = useState<Account | null>(
    // The callbacks read the ref only when a sync runs, never during a render.
    () =>
      loadCloud &&
      createAccount({
        loadCloud,
        readLocal: () => loadData(toLocalDate(new Date())),
        writeLocal: (newData) => {
          const wasSaved = saveData(newData)
          setIsSaved(wasSaved)
          if (wasSaved) setData(newData)
          return wasSaved
        },
        canReplace: () => isIdle.current,
        today: () => toLocalDate(new Date()),
      }),
  )
  const accountState = useSyncExternalStore(
    account?.subscribe ?? subscribeNothing,
    () => account?.getState() ?? null,
  )
  const hasSynced = useRef(false)

  /** The day that cards and answers count for. */
  const sessionDay = session ? getSessionDay(session.startDay, new Date()) : today

  // An update reloads the page. That must not interrupt a session or an import, or delete
  // answers that could not be saved.
  useAppUpdate(screen === 'home' && !session && !cards && !lesson && test !== 'running' && !isSettingsOpen && isSaved)

  // Another tab saved an answer. Without its data, the next save here would delete that answer.
  useEffect(() => {
    const reload = (event: StorageEvent) => {
      // Other keys, such as the account's, do not change the data shown.
      if (!event.key || event.key === STORAGE_KEY) setData(loadData(sessionDay))
    }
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

  const isBusy =
    session !== null ||
    practice !== null ||
    cards !== null ||
    lesson !== null ||
    test === 'running'
  useEffect(() => {
    isIdle.current = !isBusy
    if (!account || isBusy) return
    // At once when the app opens, later after the changes have settled.
    const timer = setTimeout(() => void account.sync(), hasSynced.current ? SYNC_DELAY : 0)
    hasSynced.current = true
    return () => clearTimeout(timer)
  }, [account, isBusy, data])

  // Also during a session, when the app is put away: the last answers must not be left behind.
  // A session's data is still never replaced.
  useEffect(() => {
    if (!account) return
    const sync = () => void account.sync()
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [account])

  function finishOnboarding(newWordsLevel?: Level) {
    const level = newWordsLevel && { newWordsLevel, newWordsStartSet: undefined }
    changeData({ ...data, settings: { ...data.settings, onboardingSeen: true, ...level } })
    setTest(null)
    // The same as after a session: the focused button is gone.
    setFocusHeading(true)
  }

  function finishTest(answers: Answer[], placement: Placement) {
    const placed = applyPlacement(data, answers, placement, today)
    changeData({ ...placed, settings: { ...placed.settings, onboardingSeen: true } })
    setTest(null)
    setIsSettingsOpen(false)
    changeScreen('home')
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

  function openGrammar(topicId?: string) {
    setLesson({ topicId })
  }

  /** A topic opened from the route leads back to it, not to the list of topics. */
  function openRouteTopic(topicId: string) {
    setLesson({ topicId, fromRoute: true })
  }

  function saveGrammarScore(topicId: string, score: number) {
    const grammarScores = addScore(data.grammarScores ?? {}, topicId, score)
    changeData({ ...data, grammarScores })
  }

  function closeGrammar() {
    setClosedTopicId(lesson?.fromRoute ? lesson.topicId : undefined)
    setLesson(null)
    setFocusHeading(true)
  }

  function changeCardFront(cardFront: CardFront) {
    changeData({ ...data, settings: { ...data.settings, cardFront } })
  }

  function closeCards() {
    setCards(null)
    setFocusHeading(true)
  }

  function changeScreen(newScreen: Screen) {
    setScreen(newScreen)
    setOpenSetId(null)
    setClosedSetId(null)
    setClosedTopicId(undefined)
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
    // A closed test must not make the introduction open on its last page.
    setTest(null)
    setIsSettingsOpen(false)
    changeScreen('home')
  }

  /** Returns whether the new data was saved. */
  function changeData(newData: StoredData): boolean {
    const wasSaved = saveData(newData)
    account?.markChanged()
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
      return (
        <HomeScreen
          {...common}
          data={data}
          today={today}
          onStart={() => startSession()}
          onCards={setCards}
        />
      )
    }
    if (screen === 'practice') {
      return (
        <PracticeScreen
          {...common}
          data={data}
          today={today}
          onStart={(mode) => setPractice({ mode })}
          onCards={setCards}
          onCardFront={changeCardFront}
          onGrammar={openGrammar}
        />
      )
    }
    if (screen === 'words') {
      return (
        <WordsScreen
          {...common}
          progress={data.progress}
          today={today}
          onPractiseVerb={(verbId) => setPractice({ mode: 'conjugation', verbId })}
          onOpenSet={(setId) => {
            changeScreen('route')
            setRouteTab('words')
            setOpenSetId(setId)
          }}
        />
      )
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
          onPractiseVerb={(verbId) => setPractice({ mode: 'conjugation', verbId })}
          onPractiseVerbs={() =>
            setPractice({ mode: 'conjugation', setId: openSet.id, allVerbs: true })
          }
          onOpenTopic={openRouteTopic}
          onCards={setCards}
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
        newWordsLevel={data.settings.newWordsLevel}
        newWordsStartSet={data.settings.newWordsStartSet}
        tab={routeTab}
        scores={data.grammarScores ?? {}}
        closedTopicId={closedTopicId}
        onTab={setRouteTab}
        onOpenSet={setOpenSetId}
        onOpenTopic={openRouteTopic}
      />
    )
  }

  return (
    <AccountEmailContext.Provider value={accountState?.email}>
      <div className="app">
        {!isSaved && (
          <p className="save-error" role="alert">
            İlerlemen kaydedilemedi. Cihazda yer kalmamış ya da tarayıcı kaydetmeyi engelliyor
            olabilir. Uygulamayı kapatırsan son değişikliklerin kaybolur.
          </p>
        )}

        {account && accountState?.choice && !isBusy ? (
          <ChooseProgress
            choice={accountState.choice}
            today={today}
            onChoose={(which) => void account.choose(which)}
            onCancel={() => void account.signOut()}
          />
        ) : test === 'running' ? (
          <PlacementTest
            vocabulary={vocabulary}
            progress={data.progress}
            onClose={() => setTest('closed')}
            onFinish={finishTest}
          />
        ) : isFirstLaunch ? (
          <Onboarding
            newPerDay={data.settings.newPerDay}
            atStart={test === 'closed'}
            onDone={finishOnboarding}
            onTest={() => setTest('running')}
          />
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
        ) : lesson ? (
          <Grammar
            topicId={lesson.topicId}
            direct={lesson.fromRoute}
            scores={data.grammarScores ?? {}}
            onScore={saveGrammarScore}
            onClose={closeGrammar}
          />
        ) : cards ? (
          <CardDeck
            words={cards}
            front={data.settings.cardFront ?? 'de'}
            progress={data.progress}
            onClose={closeCards}
          />
        ) : isSettingsOpen ? (
          <SettingsScreen
            data={data}
            today={today}
            onChange={changeData}
            onReset={resetProgress}
            onClose={closeSettings}
            onTest={() => setTest('running')}
            account={account}
            accountState={accountState}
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
                newWordsLevel: data.settings.newWordsLevel,
                newWordsStartSet: data.settings.newWordsStartSet,
                today,
              })}
            />
          </>
        )}
      </div>
    </AccountEmailContext.Provider>
  )
}
