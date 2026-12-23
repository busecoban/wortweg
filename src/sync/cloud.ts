export interface User {
  uid: string
  email: string
}

/** The progress of an account; the revision grows with every write. */
export interface Saved {
  data: string
  revision: number
}

/** What the app needs from the server; `firebaseCloud.ts` is the real one. */
export interface Cloud {
  /** The signed-in user, after a return from Google was handled. */
  getUser(): Promise<User | null>
  /** Leaves the page, or resolves when a popup was closed. */
  signIn(): Promise<void>
  signOut(): Promise<void>
  load(uid: string): Promise<Saved | null>
  /** Writes only if the revision is still `base`. Returns the new revision, else `null`. */
  save(uid: string, data: string, base: number): Promise<number | null>
  /** Asks the server, not the stored session. `false` after the account was deleted. */
  accountExists(): Promise<boolean>
  /**
   * Deletes the data and the account. After an old sign-in Google has to be asked again:
   * with `mayAskAgain` that happens, without it nothing is deleted.
   */
  deleteAccount(mayAskAgain: boolean): Promise<'deleted' | 'signing-in' | 'refused'>
}
