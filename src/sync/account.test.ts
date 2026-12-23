import { beforeEach, describe, expect, test, vi } from 'vitest'
import { makeProgress } from '../logic/testData'
import { createData, serializeData, type StoredData } from '../storage'
import { ACCOUNT_KEY, createAccount } from './account'
import { createFakeCloud } from './fakeCloud'

const today = '2026-05-10'
const withWords = (...ids: string[]): StoredData => ({
  ...createData(today),
  progress: Object.fromEntries(ids.map((id) => [id, makeProgress()])),
})

function setup(local: StoredData = createData(today)) {
  const cloud = createFakeCloud()
  const device = { data: local, canReplace: true }
  const loadCloud = vi.fn(async () => cloud)
  const account = createAccount({
    loadCloud,
    readLocal: () => device.data,
    writeLocal: (data) => {
      device.data = data
      return true
    },
    canReplace: () => device.canReplace,
    today: () => today,
  })
  /** An answer on this device. */
  const change = (data: StoredData) => {
    device.data = data
    account.markChanged()
  }
  return { cloud, device, account, loadCloud, change }
}

const words = (json: string) => Object.keys((JSON.parse(json) as StoredData).progress)

beforeEach(() => localStorage.clear())

test('loads nothing from the server for a user who never signed in', async () => {
  const { account, loadCloud, change } = setup()

  change(withWords('a'))
  await account.sync()

  expect(loadCloud).not.toHaveBeenCalled()
  expect(account.getState()).toEqual({ status: 'signed-out' })
  expect(localStorage.getItem(ACCOUNT_KEY)).toBeNull()
})

describe('at sign-in', () => {
  test('uploads the progress of the device without a question', async () => {
    const { account, cloud } = setup(withWords('a'))

    await account.signIn()

    expect(words(cloud.stored!.data)).toEqual(['a'])
    expect(account.getState()).toMatchObject({ status: 'synced', email: 'ada@example.com' })
    expect(account.getState().choice).toBeUndefined()
  })

  test('takes the progress of the account without a question', async () => {
    const { account, cloud, device } = setup()
    cloud.stored = { data: serializeData(withWords('b')), revision: 3 }

    await account.signIn()

    expect(Object.keys(device.data.progress)).toEqual(['b'])
    expect(account.getState().choice).toBeUndefined()
  })

  test.each([
    ['device', ['a']],
    ['account', ['b', 'c']],
  ] as const)('keeps the progress of the %s if it is chosen', async (which, expected) => {
    const { account, cloud, device } = setup(withWords('a'))
    cloud.stored = { data: serializeData(withWords('b', 'c')), revision: 3 }

    await account.signIn()
    expect(account.getState().choice).toMatchObject({
      atSignIn: true,
      device: { words: 1 },
      account: { words: 2 },
    })
    expect(words(cloud.stored.data)).toEqual(['b', 'c'])
    await account.choose(which)

    expect(Object.keys(device.data.progress)).toEqual(expected)
    expect(words(cloud.stored.data)).toEqual(expected)
    expect(account.getState()).toMatchObject({ status: 'synced' })
  })

  const withScores = (grammarScores: Record<string, number>): StoredData => ({
    ...createData(today),
    grammarScores,
  })

  test('does not overwrite an account that has only grammar scores', async () => {
    const { account, cloud, device } = setup()
    cloud.stored = { data: serializeData(withScores({ 'a1-1-1': 8 })), revision: 3 }

    await account.signIn()

    expect(device.data.grammarScores).toEqual({ 'a1-1-1': 8 })
    expect(cloud.stored.revision).toBe(3)
  })

  test.each(['device', 'account'] as const)(
    'keeps the best grammar scores of both sides when the %s is chosen',
    async (which) => {
      const { account, cloud, device } = setup(withScores({ 'a1-1-1': 9, 'a1-1-2': 4 }))
      cloud.stored = {
        data: serializeData(withScores({ 'a1-1-1': 7, 'a1-1-3': 10 })),
        revision: 3,
      }

      await account.signIn()
      expect(account.getState().choice).toBeDefined()
      await account.choose(which)

      const best = { 'a1-1-1': 9, 'a1-1-2': 4, 'a1-1-3': 10 }
      expect(device.data.grammarScores).toEqual(best)
      expect((JSON.parse(cloud.stored.data) as StoredData).grammarScores).toEqual(best)
      expect(account.getState()).toMatchObject({ status: 'synced' })
    },
  )

  test('changes nothing when the choice is cancelled', async () => {
    const { account, cloud, device } = setup(withWords('a'))
    cloud.stored = { data: serializeData(withWords('b')), revision: 3 }

    await account.signIn()
    await account.signOut()

    expect(Object.keys(device.data.progress)).toEqual(['a'])
    expect(words(cloud.stored.data)).toEqual(['b'])
    expect(account.getState()).toEqual({ status: 'signed-out' })
  })

  test('leaves progress that it cannot read as it is', async () => {
    const { account, cloud } = setup(withWords('a'))
    cloud.stored = { data: '{"version":99}', revision: 3 }

    await account.signIn()

    expect(cloud.stored).toEqual({ data: '{"version":99}', revision: 3 })
    expect(account.getState()).toEqual({ status: 'error' })
  })
})

describe('when signed in', () => {
  test('uploads a change', async () => {
    const { account, cloud, change } = setup()
    await account.signIn()

    change(withWords('a'))
    await account.sync()

    expect(words(cloud.stored!.data)).toEqual(['a'])
  })

  test('takes a change of another device', async () => {
    const { account, cloud, device } = setup(withWords('a'))
    await account.signIn()

    cloud.stored = { data: serializeData(withWords('a', 'b')), revision: 2 }
    await account.sync()

    expect(Object.keys(device.data.progress)).toEqual(['a', 'b'])
  })

  test('waits with a change of another device while a session runs', async () => {
    const { account, cloud, device } = setup(withWords('a'))
    await account.signIn()

    device.canReplace = false
    cloud.stored = { data: serializeData(withWords('b')), revision: 2 }
    await account.sync()

    expect(Object.keys(device.data.progress)).toEqual(['a'])
    expect(account.getState().status).toBe('waiting')
  })

  test('asks when this device and another one both changed', async () => {
    const { account, cloud, change } = setup(withWords('a'))
    await account.signIn()

    change(withWords('a', 'b'))
    cloud.stored = { data: serializeData(withWords('a', 'c')), revision: 2 }
    await account.sync()

    expect(account.getState().choice).toMatchObject({ atSignIn: false })
    expect(words(cloud.stored.data)).toEqual(['a', 'c'])
  })

  test('uploads a change later if it was made without a connection', async () => {
    const { account, cloud, change } = setup()
    await account.signIn()
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    cloud.isOffline = true

    change(withWords('a'))
    await account.sync()
    expect(account.getState().status).toBe('waiting')

    online.mockRestore()
    cloud.isOffline = false
    await account.sync()

    expect(words(cloud.stored!.data)).toEqual(['a'])
    expect(account.getState().status).toBe('synced')
  })

  test('keeps the progress on the device after sign-out', async () => {
    const { account, cloud, device, change } = setup()
    await account.signIn()
    change(withWords('a'))

    await account.signOut()

    expect(words(cloud.stored!.data)).toEqual(['a'])
    expect(Object.keys(device.data.progress)).toEqual(['a'])
    expect(account.getState()).toEqual({ status: 'signed-out' })
  })

  test('deletes the account and keeps the progress of the device', async () => {
    const { account, cloud, device } = setup(withWords('a'))
    await account.signIn()

    await account.deleteAccount()

    expect(cloud.stored).toBeNull()
    expect(cloud.user).toBeNull()
    expect(Object.keys(device.data.progress)).toEqual(['a'])
    expect(account.getState()).toEqual({ status: 'signed-out' })
  })

  test('finishes deleting after Google asked to sign in again', async () => {
    const { account, cloud } = setup(withWords('a'))
    await account.signIn()

    cloud.asksAgain = true
    await account.deleteAccount()
    expect(cloud.stored).not.toBeNull()

    await account.sync()

    expect(cloud.stored).toBeNull()
    expect(account.getState()).toEqual({ status: 'signed-out' })
  })

  test('asks for the deletion once if the user comes back without signing in', async () => {
    const { account, cloud } = setup(withWords('a'))
    await account.signIn()

    cloud.asksAgain = true
    cloud.givesUp = true
    await account.deleteAccount()
    await account.sync()
    await account.sync()

    expect(cloud.stored).not.toBeNull()
    expect(account.getState()).toMatchObject({ status: 'synced', deleteFailed: true })
  })

  test('does not delete later what could not be deleted without a connection', async () => {
    const { account, cloud } = setup(withWords('a'))
    await account.signIn()

    cloud.isOffline = true
    await account.deleteAccount()
    expect(account.getState().deleteFailed).toBe(true)
    cloud.isOffline = false
    await account.sync()

    expect(cloud.stored).not.toBeNull()
  })

  test('does not bring back an account that another device deleted', async () => {
    const { account, cloud } = setup(withWords('a'))
    await account.signIn()

    cloud.stored = null
    cloud.isDeleted = true
    await account.sync()

    expect(cloud.stored).toBeNull()
    expect(account.getState()).toEqual({ status: 'signed-out' })
  })

  /** Runs `during` while the server is asked for the progress. */
  function onLoad(cloud: ReturnType<typeof createFakeCloud>, during: () => void) {
    const load = cloud.load
    cloud.load = async () => {
      cloud.load = load
      const result = await load()
      during()
      return result
    }
  }

  test('uploads an answer given while the server was asked', async () => {
    const { account, cloud, change } = setup()
    await account.signIn()

    onLoad(cloud, () => change(withWords('a')))
    await account.sync()
    await account.sync()

    expect(words(cloud.stored!.data)).toEqual(['a'])
  })

  test('does not overwrite an answer given while another change was loaded', async () => {
    const { account, cloud, device, change } = setup()
    await account.signIn()

    cloud.stored = { data: serializeData(withWords('b')), revision: 2 }
    onLoad(cloud, () => change(withWords('a')))
    await account.sync()

    expect(Object.keys(device.data.progress)).toEqual(['a'])
    expect(account.getState().choice).toBeDefined()
  })

  test('recognises its own write whose answer was lost', async () => {
    const { account, cloud, change } = setup()
    await account.signIn()
    const save = cloud.save
    cloud.save = async (...args) => {
      cloud.save = save
      await save(...args)
      throw new Error('connection lost')
    }

    change(withWords('a'))
    await account.sync()
    change(withWords('a', 'b'))
    await account.sync()

    expect(account.getState().choice).toBeUndefined()
    expect(words(cloud.stored!.data)).toEqual(['a', 'b'])
  })
})
