import { act, renderHook } from '@testing-library/react'
import { registerSW, type RegisterSWOptions } from 'virtual:pwa-register'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useAppUpdate } from './useAppUpdate'

vi.mock('virtual:pwa-register', () => ({ registerSW: vi.fn() }))

const applyUpdate = vi.fn()
const getOptions = () => vi.mocked(registerSW).mock.calls[0][0] as Required<RegisterSWOptions>

beforeEach(() => {
  applyUpdate.mockReset().mockResolvedValue(undefined)
  vi.mocked(registerSW).mockReset().mockReturnValue(applyUpdate)
})

afterEach(() => vi.unstubAllGlobals())

const renderUpdate = (canUpdate: boolean) =>
  renderHook((props) => useAppUpdate(props.canUpdate), { initialProps: { canUpdate } })

test('applies an update at once when nothing is interrupted', () => {
  renderUpdate(true)
  expect(applyUpdate).not.toHaveBeenCalled()

  act(() => getOptions().onNeedRefresh())

  expect(applyUpdate).toHaveBeenCalledOnce()
})

test('keeps an update waiting until the session is over', () => {
  const { rerender } = renderUpdate(false)
  act(() => getOptions().onNeedRefresh())
  expect(applyUpdate).not.toHaveBeenCalled()

  rerender({ canUpdate: true })

  expect(applyUpdate).toHaveBeenCalledOnce()
  expect(registerSW).toHaveBeenCalledOnce()
})

test('reloads after an update by another tab only when the session is over', () => {
  const reload = vi.fn()
  vi.stubGlobal('location', { reload })
  const { rerender } = renderUpdate(false)

  act(() => getOptions().onNeedReload())
  expect(reload).not.toHaveBeenCalled()

  rerender({ canUpdate: true })
  expect(reload).toHaveBeenCalledOnce()
})

test('looks for an update when the app is opened again', () => {
  const update = vi.fn().mockRejectedValue(new Error('Offline'))
  renderUpdate(true)
  getOptions().onRegisteredSW('/sw.js', { update } as unknown as ServiceWorkerRegistration)

  document.dispatchEvent(new Event('visibilitychange'))

  expect(update).toHaveBeenCalledOnce()
})
