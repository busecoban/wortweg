import { addScore } from '../logic/grammarRound'
import { parseData, serializeData, type StoredData } from '../storage'
import type { LocalDate } from '../types'
import type { Cloud, Saved, User } from './cloud'

export const ACCOUNT_KEY = 'wortweg:account'

/** What this device remembers about the account. */
type Meta = { step: 'signing-in'; changes: number } | SignedIn

interface SignedIn {
  step: 'signed-in' | 'deleting'
  uid: string
  email: string
  revision: number
  /** Counts the changes made on this device. */
  changes: number
  /** The value of `changes` that the account already has. */
  saved: number
  /** The content of the last write, to recognise it if its answer never arrived. */
  sending?: string
  syncedAt?: number
}

export interface Summary {
  words: number
  lastStudied?: LocalDate
}

export interface AccountState {
  status: 'signed-out' | 'busy' | 'synced' | 'waiting' | 'error'
  email?: string
  syncedAt?: number
  /** The device and the account have different progress, and the user has to pick one. */
  choice?: { atSignIn: boolean; device: Summary; account: Summary }
  deleteFailed?: boolean
}

export interface AccountOptions {
  loadCloud: () => Promise<Cloud>
  readLocal: () => StoredData
  /** Returns whether the data was saved. */
  writeLocal: (data: StoredData) => boolean
  /** False while a session runs: its data must not be replaced. */
  canReplace: () => boolean
  today: () => LocalDate
}

export function summarize(data: StoredData): Summary {
  const days = [
    ...(data.studiedDays ?? []),
    ...Object.values(data.progress).map((progress) => progress.lastSeen),
  ].sort()
  return { words: Object.keys(data.progress).length, lastStudied: days.at(-1) }
}

function hasProgress(data: StoredData): boolean {
  return (
    summarize(data).lastStudied !== undefined || Object.keys(data.grammarScores ?? {}).length > 0
  )
}

/** The chosen data, with the best grammar score of both sides for every topic. */
function withBestScores(kept: StoredData, other: StoredData): StoredData {
  const scores = Object.entries(other.grammarScores ?? {}).reduce(
    (all, [topicId, score]) => addScore(all, topicId, score),
    kept.grammarScores ?? {},
  )
  return Object.keys(scores).length > 0 ? { ...kept, grammarScores: scores } : kept
}

function content({ progress, settings, studiedDays, grammarScores }: StoredData): string {
  // Left out while missing, so that fingerprints of earlier versions still match.
  const scores = grammarScores ? [grammarScores] : []
  return JSON.stringify([progress, settings, studiedDays ?? [], ...scores])
}

function isSame(a: StoredData, b: StoredData): boolean {
  return content(a) === content(b)
}

/** A short, non-cryptographic fingerprint. */
function fingerprint(text: string): string {
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0
  return `${text.length}:${hash}`
}

/** Sign-in and sync. `localStorage` stays the copy the app reads. */
export function createAccount(options: AccountOptions) {
  const listeners = new Set<() => void>()
  const start = readMeta()
  let state: AccountState =
    start && start.step !== 'signing-in'
      ? { status: 'waiting', email: start.email, syncedAt: start.syncedAt }
      : { status: start ? 'busy' : 'signed-out' }
  /** One task at a time: two writes at once would look like a change on another device. */
  let queue: Promise<unknown> = Promise.resolve()

  function setState(next: AccountState) {
    state = next
    listeners.forEach((listener) => listener())
  }

  function run(task: (cloud: Cloud) => Promise<void>): Promise<void> {
    const result = queue.then(async () => {
      try {
        await task(await options.loadCloud())
      } catch {
        const meta = readMeta()
        if (!meta || meta.step === 'signing-in') {
          // Without a connection the return from Google is finished later.
          if (navigator.onLine) removeMeta()
          setState({ status: 'error' })
        } else {
          setState({ ...state, status: navigator.onLine ? 'error' : 'waiting' })
        }
      }
    })
    queue = result
    return result
  }

  function signedOut() {
    removeMeta()
    setState({ status: 'signed-out' })
  }

  function finish(meta: SignedIn) {
    // Read again: an answer or a sign-out can happen while the server is asked.
    const current = readMeta()
    if (!current) return signedOut()
    const syncedAt = Date.now()
    writeMeta({ ...meta, changes: current.changes, sending: undefined, syncedAt })
    const { deleteFailed } = state
    setState({ status: 'synced', email: meta.email, syncedAt, deleteFailed })
  }

  function read(remote: Saved): StoredData {
    const data = parseData(remote.data, options.today())
    // For example written by a newer version of the app: it must not be overwritten.
    if (!data) throw new Error('The stored progress cannot be read')
    return data
  }

  function replace(meta: SignedIn, remote: Saved) {
    if (!options.canReplace()) {
      setState({ ...state, status: 'waiting' })
      return
    }
    // Without this check a later change would overwrite the account with the old data.
    if (!options.writeLocal(read(remote))) {
      setState({ ...state, status: 'error' })
      return
    }
    finish({ ...meta, revision: remote.revision, saved: readMeta()?.changes ?? meta.changes })
  }

  async function upload(cloud: Cloud, meta: SignedIn, base: number) {
    const data = options.readLocal()
    const changes = readMeta()?.changes ?? meta.changes
    const sending = fingerprint(content(data))
    const current = readMeta()
    if (current && current.step !== 'signing-in') writeMeta({ ...current, sending })
    const revision = await cloud.save(meta.uid, serializeData(data), base)
    if (revision === null) {
      // Another device wrote in between; the next sync sees its revision.
      setState({ ...state, status: 'waiting' })
      return
    }
    finish({ ...meta, revision, saved: changes })
  }

  function ask(meta: SignedIn | null, user: User, remote: Saved) {
    setState({
      status: 'waiting',
      email: user.email,
      syncedAt: meta?.syncedAt,
      choice: {
        atSignIn: !meta,
        device: summarize(options.readLocal()),
        account: summarize(read(remote)),
      },
    })
  }

  const newMeta = ({ uid, email }: User): SignedIn => ({
    step: 'signed-in',
    uid,
    email,
    revision: 0,
    changes: readMeta()?.changes ?? 0,
    saved: 0,
  })

  async function firstSync(cloud: Cloud, user: User) {
    const remote = await cloud.load(user.uid)
    if (remote && hasProgress(read(remote))) {
      const local = options.readLocal()
      if (hasProgress(local) && !isSame(local, read(remote))) ask(null, user, remote)
      else replace(newMeta(user), remote)
    } else {
      await upload(cloud, newMeta(user), remote?.revision ?? 0)
    }
  }

  async function syncNow(cloud: Cloud) {
    const start = readMeta()
    if (!start) return
    const user = await cloud.getUser()
    if (!user) return signedOut()
    if (start.step === 'signing-in') return firstSync(cloud, user)
    if (user.uid !== start.uid) return signedOut()
    if (start.step === 'deleting') return resumeDeletion(cloud, start)

    const remote = await cloud.load(user.uid)
    // Read again: an answer or a sign-out can happen while the server is asked.
    const meta = readMeta()
    if (!meta || meta.step === 'signing-in' || meta.uid !== user.uid) return
    const isDirty = meta.changes !== meta.saved

    if (!remote) {
      // Deleted on another device: writing it again would keep data nobody can delete.
      if (meta.revision > 0 && !(await cloud.accountExists())) return signedOut()
      await upload(cloud, meta, 0)
    } else if (remote.revision !== meta.revision) {
      const theirs = read(remote)
      if (fingerprint(content(theirs)) === meta.sending) {
        // The last write of this device arrived, only its answer did not.
        await upload(cloud, meta, remote.revision)
      } else if (isDirty && !isSame(options.readLocal(), theirs)) {
        ask(meta, user, remote)
      } else {
        replace(meta, remote)
      }
    } else if (isDirty) {
      await upload(cloud, meta, remote.revision)
    } else {
      finish(meta)
    }
  }

  async function remove(cloud: Cloud, meta: SignedIn) {
    // Remembered for the return from Google, in case it asks to sign in again.
    writeMeta({ ...meta, step: 'deleting' })
    try {
      const result = await cloud.deleteAccount(true)
      if (result === 'deleted') signedOut()
    } catch (error) {
      writeMeta({ ...meta, step: 'signed-in' })
      setState({ ...state, deleteFailed: true })
      throw error
    }
  }

  /** Tried once: whoever came back without signing in has to ask for the deletion again. */
  async function resumeDeletion(cloud: Cloud, meta: SignedIn) {
    writeMeta({ ...meta, step: 'signed-in' })
    setState({ ...state, deleteFailed: true })
    if ((await cloud.deleteAccount(false)) === 'deleted') signedOut()
    else await syncNow(cloud)
  }

  return {
    getState: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /** Does nothing, and loads nothing, for a user who never signed in. */
    sync(): Promise<void> {
      return readMeta() ? run(syncNow) : Promise.resolve()
    },

    /** Call after every change that the user made to the local data. */
    markChanged() {
      const meta = readMeta()
      if (meta) writeMeta({ ...meta, changes: meta.changes + 1 })
    },

    signIn(): Promise<void> {
      writeMeta({ step: 'signing-in', changes: 0 })
      setState({ status: 'busy' })
      return run(async (cloud) => {
        await cloud.signIn()
        await syncNow(cloud)
      })
    },

    choose(which: 'device' | 'account'): Promise<void> {
      return run(async (cloud) => {
        const user = await cloud.getUser()
        if (!user) return signedOut()
        const current = readMeta()
        const meta = current && current.step !== 'signing-in' ? current : newMeta(user)
        const remote = await cloud.load(user.uid)
        if (!remote) return upload(cloud, meta, 0)
        const local = options.readLocal()
        const theirs = read(remote)
        const chosen =
          which === 'device' ? withBestScores(local, theirs) : withBestScores(theirs, local)
        if (!isSame(chosen, local)) {
          if (!options.canReplace()) return setState({ ...state, status: 'waiting' })
          if (!options.writeLocal(chosen)) return setState({ ...state, status: 'error' })
        }
        if (!isSame(chosen, theirs)) return upload(cloud, meta, remote.revision)
        finish({ ...meta, revision: remote.revision, saved: readMeta()?.changes ?? meta.changes })
      })
    },

    /** The progress stays on this device. */
    signOut(): Promise<void> {
      return run(async (cloud) => {
        const { choice } = state
        // Saves the last answers first; without a connection they stay on the device.
        if (!choice && readMeta()?.step === 'signed-in') await syncNow(cloud).catch(() => {})
        await cloud.signOut()
        signedOut()
      })
    },

    deleteAccount(): Promise<void> {
      return run(async (cloud) => {
        const meta = readMeta()
        if (meta && meta.step !== 'signing-in') await remove(cloud, meta)
      })
    },
  }
}

export type Account = ReturnType<typeof createAccount>

function readMeta(): Meta | null {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null') as Meta | null
  } catch {
    return null
  }
}

function writeMeta(meta: Meta) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(meta))
  } catch {
    // The app already warns when the storage is full or blocked.
  }
}

function removeMeta() {
  try {
    localStorage.removeItem(ACCOUNT_KEY)
  } catch {
    // Nothing to remove if the storage is blocked.
  }
}
