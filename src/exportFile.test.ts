import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { exportFile } from './exportFile'

const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
const share = vi.fn()
const canShare = vi.fn()

function setInstalled(matches: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches }))
}

beforeEach(() => {
  click.mockReset().mockImplementation(() => {})
  share.mockReset().mockResolvedValue(undefined)
  canShare.mockReset().mockReturnValue(true)
  vi.stubGlobal('navigator', { share, canShare })
  URL.createObjectURL = vi.fn(() => 'blob:test')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => vi.unstubAllGlobals())

test('downloads the file in a browser tab', async () => {
  setInstalled(false)

  await exportFile('progress.json', '{}')

  expect(click.mock.contexts[0]).toMatchObject({ download: 'progress.json', href: 'blob:test' })
  expect(share).not.toHaveBeenCalled()
})

test('shares the file in an installed app', async () => {
  setInstalled(true)

  await exportFile('progress.json', '{"a":1}')

  const [file] = share.mock.calls[0][0].files as File[]
  expect(file.name).toBe('progress.json')
  expect(await file.text()).toBe('{"a":1}')
  expect(click).not.toHaveBeenCalled()
})

test('downloads the file in an installed app that cannot share it', async () => {
  setInstalled(true)
  canShare.mockReturnValue(false)

  await exportFile('progress.json', '{}')

  expect(click).toHaveBeenCalledOnce()
})

test('ignores a closed share sheet but reports other errors', async () => {
  setInstalled(true)

  share.mockRejectedValue(new DOMException('', 'AbortError'))
  await expect(exportFile('progress.json', '{}')).resolves.toBeUndefined()

  share.mockRejectedValue(new DOMException('', 'NotAllowedError'))
  await expect(exportFile('progress.json', '{}')).rejects.toThrow()
})
