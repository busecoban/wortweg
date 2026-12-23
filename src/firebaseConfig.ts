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

/**
 * The site and its pull request previews. Sign-in runs on these hosts themselves, see
 * `worker/index.ts`; a preview also has to be registered with Google before it can be used.
 */
export function isAppHost(hostname: string): boolean {
  return /^(pr-\d+-)?wortweg\.busecoban\.workers\.dev$/.test(hostname)
}
