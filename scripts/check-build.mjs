// Checks that the build in `dist/` can be installed, works offline and has its security headers.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const DIST = join(import.meta.dirname, '..', 'dist')
const read = (file) => readFileSync(join(DIST, file), 'utf8')

const html = read('index.html')
assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/, 'Manifest is not linked')

const manifest = JSON.parse(read('manifest.webmanifest'))
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.start_url, '/')
for (const size of ['192x192', '512x512']) {
  assert.ok(
    manifest.icons.some((icon) => icon.sizes === size),
    `Icon ${size} is missing`,
  )
}
for (const { src } of manifest.icons) assert.ok(existsSync(join(DIST, src)), `${src} is missing`)

// Cloudflare applies the headers in this file to every response.
const headers = read('_headers')
assert.match(headers, /^\/\*$/m, 'The security headers do not apply to every path')
const policy = headers.match(/^ {2}Content-Security-Policy: (.+)$/m)?.[1]
assert.ok(policy, 'The content security policy is missing')
// apis.google.com is the loader that Google sign-in needs.
for (const directive of [
  "default-src 'none'",
  "script-src 'self' https://apis.google.com",
  "frame-ancestors 'none'",
]) {
  assert.ok(policy.split('; ').includes(directive), `The policy does not contain ${directive}`)
}
assert.doesNotMatch(policy, /unsafe-/, 'The policy allows inline or evaluated code')
for (const header of [
  'X-Content-Type-Options: nosniff',
  'X-Frame-Options: DENY',
  'Referrer-Policy: no-referrer',
  'Permissions-Policy: camera=(), microphone=(), geolocation=()',
]) {
  assert.ok(headers.split('\n').includes(`  ${header}`), `The header "${header}" is missing`)
}

const serviceWorker = read('sw.js')
// Sign-in pages must come from the network, not from the cached app.
assert.ok(serviceWorker.includes('denylist:[/^\\/__\\//]'), 'Sign-in pages are served from the cache')
const assets = readdirSync(join(DIST, 'assets')).map((file) => `assets/${file}`)
const code = assets.filter((file) => /\.(js|css)$/.test(file))
const fonts = assets.filter((file) => /-latin-(ext-)?wght-/.test(file))
assert.ok(code.some((file) => file.endsWith('.js')), 'The script is missing')
assert.ok(code.some((file) => file.endsWith('.css')), 'The stylesheet is missing')
assert.equal(fonts.length, 4, 'Two fonts with two alphabets each are expected')

const requiredFiles = ['index.html', 'manifest.webmanifest', ...code, ...fonts]
for (const file of requiredFiles) {
  assert.ok(serviceWorker.includes(`"${file}"`), `${file} is not available offline`)
}

console.log(`Build check passed: ${requiredFiles.length} files are available offline.`)
