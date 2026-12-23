import { expect, test } from 'vitest'
import { isAppHost } from './firebaseConfig'

test('signs in on the site and its previews only', () => {
  expect(isAppHost('wortweg.busecoban.workers.dev')).toBe(true)
  expect(isAppHost('pr-18-wortweg.busecoban.workers.dev')).toBe(true)
  expect(isAppHost('localhost')).toBe(false)
  expect(isAppHost('wortweg.busecoban.workers.dev.example.com')).toBe(false)
  expect(isAppHost('evil-wortweg.busecoban.workers.dev')).toBe(false)
})
