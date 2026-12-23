import type { Cloud, Saved, User } from './cloud'

/** A server in memory, for tests. */
export function createFakeCloud() {
  const cloud = {
    user: null as User | null,
    stored: null as Saved | null,
    isOffline: false,
    /** The next deletion needs a new sign-in first. */
    asksAgain: false,
    /** The user leaves Google's page without signing in again. */
    givesUp: false,
    /** The account was deleted on another device. */
    isDeleted: false,

    async getUser() {
      return cloud.user
    },
    async signIn() {
      cloud.user = { uid: 'u1', email: 'ada@example.com' }
    },
    async signOut() {
      cloud.user = null
    },
    async load() {
      if (cloud.isOffline) throw new Error('offline')
      return cloud.stored
    },
    async save(_uid: string, data: string, base: number) {
      if (cloud.isOffline) throw new Error('offline')
      if ((cloud.stored?.revision ?? 0) !== base) return null
      cloud.stored = { data, revision: base + 1 }
      return base + 1
    },
    async accountExists() {
      return !cloud.isDeleted
    },
    async deleteAccount(mayAskAgain: boolean) {
      if (cloud.isOffline) throw new Error('offline')
      if (cloud.asksAgain) {
        if (!mayAskAgain) return 'refused' as const
        // The user signs in again on Google's page, unless they come back without it.
        cloud.asksAgain = cloud.givesUp
        return 'signing-in' as const
      }
      cloud.stored = null
      cloud.user = null
      return 'deleted' as const
    },
  }
  return cloud satisfies Cloud
}
