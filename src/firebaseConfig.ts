/** The values of the Firebase web app. They identify the project and are not secrets. */
export interface FirebaseConfig {
  apiKey: string
  projectId: string
  appId: string
}

/** With `null` the app offers no sign-in. */
export const firebaseConfig: FirebaseConfig | null = {
  apiKey: 'AIzaSyDjAHd0rvH7VPrH3M7ZQhk8Ia4X-PaiJWM',
  projectId: 'wortweg-app',
  appId: '1:68672955508:web:06cf24493b1d2aa63cdd21',
}

/** The production host. Sign-in runs on this host itself, see `worker/index.ts`. */
export const APP_HOST = 'wortweg.busecoban.workers.dev'
