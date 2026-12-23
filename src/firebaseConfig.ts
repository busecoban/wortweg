/** The values of the Firebase web app. They identify the project and are not secrets. */
export interface FirebaseConfig {
  apiKey: string
  projectId: string
  appId: string
}

/** `null` until the Firebase project exists; the app then offers no sign-in. */
export const firebaseConfig: FirebaseConfig | null = null as FirebaseConfig | null

/** The production host. Sign-in runs on this host itself, see `worker/index.ts`. */
export const APP_HOST = 'wortweg.busecoban.workers.dev'
