// @vitest-environment node
// Needs the Firestore emulator: `npm run test:rules`.
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-wortweg',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const as = (uid: string) => env.authenticatedContext(uid).firestore()
const own = () => doc(as('ada'), 'users/ada')
const stored = (revision: number) => ({ data: '{}', revision })
const seed = () =>
  env.withSecurityRulesDisabled((context) =>
    setDoc(doc(context.firestore(), 'users/ada'), stored(1)),
  )

describe('access', () => {
  test('a user reads, writes and deletes their own progress', async () => {
    await assertSucceeds(setDoc(own(), stored(1)))
    await assertSucceeds(getDoc(own()))
    await assertSucceeds(setDoc(own(), stored(2)))
    await assertSucceeds(deleteDoc(own()))
  })

  test('another user gets nothing', async () => {
    await seed()
    const theirs = doc(as('eve'), 'users/ada')

    await assertFails(getDoc(theirs))
    await assertFails(setDoc(theirs, stored(2)))
    await assertFails(deleteDoc(theirs))
  })

  test('without sign-in there is no access', async () => {
    await seed()
    const open = doc(env.unauthenticatedContext().firestore(), 'users/ada')

    await assertFails(getDoc(open))
    await assertFails(setDoc(open, stored(2)))
  })

  test('nobody lists the users or writes elsewhere', async () => {
    await assertFails(getDocs(collection(as('ada'), 'users')))
    await assertFails(setDoc(doc(as('ada'), 'other/ada'), stored(1)))
    await assertFails(setDoc(doc(as('ada'), 'users/ada/more/one'), stored(1)))
  })
})

describe('what is written', () => {
  test('a new document starts at revision 1', async () => {
    await assertFails(setDoc(own(), stored(2)))
  })

  test('the revision grows by exactly one', async () => {
    await seed()

    await assertFails(setDoc(own(), stored(1)))
    await assertFails(setDoc(own(), stored(3)))
  })

  test('only the two fields, with the right types', async () => {
    await assertFails(setDoc(own(), { ...stored(1), extra: true }))
    await assertFails(setDoc(own(), { revision: 1 }))
    await assertFails(setDoc(own(), { data: 5, revision: 1 }))
    await assertFails(setDoc(own(), { data: '{}', revision: '1' }))
  })

  test('the size is limited', async () => {
    await assertSucceeds(setDoc(own(), { data: 'x'.repeat(899_999), revision: 1 }))
    await assertFails(setDoc(own(), { data: 'x'.repeat(900_000), revision: 2 }))
  })
})
