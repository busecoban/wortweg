// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest'
import worker from './index'

const env = { ASSETS: { fetch: vi.fn(async () => new Response('file')) } }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
  vi.doUnmock('../src/firebaseConfig')
})

test('serves other paths as files', async () => {
  const response = await worker.fetch(new Request('https://app.example/index.html'), env)

  expect(await response.text()).toBe('file')
})

test('forwards the sign-in pages to the Firebase project', async () => {
  vi.doMock('../src/firebaseConfig', () => ({ firebaseConfig: { projectId: 'demo' } }))
  const forward = vi.fn(async () => new Response('sign-in'))
  vi.stubGlobal('fetch', forward)
  const { default: configured } = await import('./index')

  await configured.fetch(new Request('https://app.example/__/auth/handler?a=1'), env)

  const [request, init] = forward.mock.calls[0] as unknown as [Request, RequestInit]
  expect(request.url).toBe('https://demo.firebaseapp.com/__/auth/handler?a=1')
  expect(init).toEqual({ redirect: 'manual' })
})
