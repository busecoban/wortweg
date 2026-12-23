import { parseData, serializeData, type StoredData } from '../storage'
import type { LocalDate } from '../types'
import type { Cloud, Saved, User } from './cloud'

export const ACCOUNT_KEY = 'wortweg:account'

/** What this device remembers about the account. */
type Meta =
  | { step: 'signing-in' }
  | { step: 'signed-in' | 'deleting'; uid: string; email: string; revision: number; changes: number
      /** The number of local changes that the account already has. */
      saved: number; syncedAt?: number }

type SignedIn = Exclude<Meta, { step: 'signing-in' }>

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
}

export interface AccountOptions {
  loadCloud: () => Promise<Cloud>
  readLocal: () => StoredData
  writeLocal: (data: StoredData) => void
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
  return summarize(data).lastStudied !== undefined
}

function isSame(a: StoredData, b: StoredData): boolean {
  const content = ({ progress, settings, studiedDays }: StoredData) =>
    JSON.stringify([progress, settings, studiedDays ?? []])
  return content(a) === content(b)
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
          removeMeta()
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
    const syncedAt = Date.now()
    writeMeta({ ...meta, syncedAt })
    setState({ status: 'synced', email: meta.email, syncedAt })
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
    options.writeLocal(read(remote))
    finish({ ...meta, revision: remote.revision, saved: meta.changes })
  }

  async function upload(cloud: Cloud, meta: SignedIn, base: number) {
    const revision = await cloud.save(meta.uid, serializeData(options.readLocal()), base)
    if (revision === null) {
      // Another device wrote in between; the next sync sees its revision.
      setState({ ...state, status: 'waiting' })
      return
    }
    // Answers given during the write stay marked as not saved.
    const current = readMeta()
    const changes = current && current.step !== 'signing-in' ? current.changes : meta.changes
    finish({ ...meta, revision, saved: meta.changes, changes })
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
    changes: 0,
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
    const meta = readMeta()
    if (!meta) return
    const user = await cloud.getUser()
    if (!user) return signedOut()
    if (meta.step === 'signing-in') return firstSync(cloud, user)
    if (user.uid !== meta.uid) return signedOut()
    if (meta.step === 'deleting') return remove(cloud, meta)

    const remote = await cloud.load(meta.uid)
    const isDirty = meta.changes !== meta.saved
    if (remote && remote.revision !== meta.revision) {
      if (isDirty && !isSame(options.readLocal(), read(remote))) ask(meta, user, remote)
      else replace(meta, remote)
    } else if (isDirty || !remote) {
      await upload(cloud, meta, remote?.revision ?? 0)
    } else {
      finish(meta)
    }
  }

  async function remove(cloud: Cloud, meta: SignedIn) {
    writeMeta({ ...meta, step: 'deleting' })
    if ((await cloud.deleteAccount()) === 'deleted') signedOut()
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
      if (meta && meta.step !== 'signing-in') writeMeta({ ...meta, changes: meta.changes + 1 })
    },

    signIn(): Promise<void> {
      writeMeta({ step: 'signing-in' })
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
        if (which === 'account' && remote) replace(meta, remote)
        else await upload(cloud, meta, remote?.revision ?? 0)
      })
    },

    /** The progress stays on this device. */
    signOut(): Promise<void> {
      return run(async (cloud) => {
        const { choice } = state
        // Saves the last answers first; without a connection they stay on the device.
        if (!choice) await syncNow(cloud).catch(() => {})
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
