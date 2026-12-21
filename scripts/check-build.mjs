// Checks that the build in `dist/` can be installed and works offline.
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

const serviceWorker = read('sw.js')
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
