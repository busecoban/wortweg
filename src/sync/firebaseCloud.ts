import { initializeApp } from 'firebase/app'
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  deleteUser,
  reauthenticateWithPopup,
  reauthenticateWithRedirect,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth'
import { deleteDoc, doc, getDoc, getFirestore, runTransaction } from 'firebase/firestore/lite'
import { isAppHost, type FirebaseConfig } from '../firebaseConfig'
import type { Cloud, Saved } from './cloud'

/** A recent sign-in that Firebase accepts for deleting an account. */
const RECENT_MS = 4 * 60 * 1000

export function createFirebaseCloud(config: FirebaseConfig): Cloud {
  // On the app's own hosts, sign-in redirects on the same origin: Safari and the installed app
  // block the storage of another one. Elsewhere, such as on localhost, a popup is used.
  const redirects = isAppHost(location.hostname)
  const app = initializeApp({
    ...config,
    authDomain: redirects ? location.hostname : `${config.projectId}.firebaseapp.com`,
  })
  const auth = getAuth(app)
  const db = getFirestore(app)
  const google = new GoogleAuthProvider()
  const userDoc = (uid: string) => doc(db, 'users', uid)

  return {
    async getUser() {
      await getRedirectResult(auth)
      await auth.authStateReady()
      const user = auth.currentUser
      return user && { uid: user.uid, email: user.email ?? '' }
    },

    async signIn() {
      if (redirects) {
        // Back from Google's page can restore this one as it was left, still waiting.
        window.addEventListener('pageshow', (event) => event.persisted && location.reload())
        await signInWithRedirect(auth, google)
      } else {
        await signInWithPopup(auth, google)
      }
    },

    signOut: () => signOut(auth),

    async load(uid) {
      const snapshot = await getDoc(userDoc(uid))
      return (snapshot.data() as Saved | undefined) ?? null
    },

    save(uid, data, base) {
      return runTransaction(db, async (transaction) => {
        const current = (await transaction.get(userDoc(uid))).data() as Saved | undefined
        if ((current?.revision ?? 0) !== base) return null
        transaction.set(userDoc(uid), { data, revision: base + 1 })
        return base + 1
      })
    },

    async accountExists() {
      try {
        await auth.currentUser?.getIdToken(true)
        return auth.currentUser !== null
      } catch (error) {
        const { code } = error as { code?: string }
        if (code === 'auth/user-token-expired' || code === 'auth/user-not-found') return false
        throw error
      }
    },

    async deleteAccount(mayAskAgain) {
      const user = auth.currentUser
      if (!user) throw new Error('Not signed in')
      // Asked before the data is deleted: the account must not stay behind without it.
      const { authTime } = await user.getIdTokenResult(true)
      if (Date.now() - Date.parse(authTime) > RECENT_MS) {
        if (!mayAskAgain) return 'refused'
        if (redirects) {
          await reauthenticateWithRedirect(user, google)
          return 'signing-in'
        }
        await reauthenticateWithPopup(user, google)
      }
      await deleteDoc(userDoc(user.uid))
      await deleteUser(user)
      return 'deleted'
    },
  }
}
