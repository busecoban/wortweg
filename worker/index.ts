import { firebaseConfig } from '../src/firebaseConfig'

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

/**
 * Serves Firebase's sign-in pages under this origin. Safari and the installed app block the
 * storage of another origin, so a sign-in through `firebaseapp.com` would not come back.
 * Only `/__/*` reaches this script; everything else is served as a static file.
 */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/__/')) return env.ASSETS.fetch(request)
    if (!firebaseConfig) return Promise.resolve(new Response(null, { status: 404 }))

    url.protocol = 'https:'
    url.hostname = `${firebaseConfig.projectId}.firebaseapp.com`
    url.port = ''
    // Redirects are passed on, so that the browser follows them itself.
    return fetch(new Request(url, request), { redirect: 'manual' })
  },
}
