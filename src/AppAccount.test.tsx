import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { App } from './App'
import { makeProgress, makeVocabulary } from './logic/testData'
import { createData, loadData, saveData, serializeData } from './storage'
import { createFakeCloud } from './sync/fakeCloud'

const today = new Date().toLocaleDateString('sv-SE')
const vocabulary = makeVocabulary({ a: 4 })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  localStorage.clear()
  const data = createData(today)
  data.settings.onboardingSeen = true
  data.progress = { a1: makeProgress() }
  saveData(data)
})

function renderApp(cloud = createFakeCloud()) {
  render(<App vocabulary={vocabulary} loadCloud={async () => cloud} />)
  click('Ayarlar')
  return cloud
}

test('offers no sign-in without a server', () => {
  render(<App vocabulary={vocabulary} loadCloud={null} />)
  click('Ayarlar')

  expect(screen.queryByRole('heading', { name: 'Hesap' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Gizlilik' })).not.toBeInTheDocument()
})

test('signs in, shows the account and signs out', async () => {
  renderApp()

  click('Google ile giriş yap')

  expect(await screen.findByText('ada@example.com')).toBeInTheDocument()
  expect(screen.getByText('Eşitlendi')).toBeInTheDocument()
  const backup = { name: 'İlerleme bu cihazda' }
  expect(screen.queryByRole('heading', backup)).not.toBeInTheDocument()
  click('Geri')
  expect(screen.getByRole('button', { name: 'Hesap ve ayarlar' })).toHaveTextContent('A')
  click('Hesap ve ayarlar')
  click('Çıkış yap')
  expect(await screen.findByRole('button', { name: 'Google ile giriş yap' })).toBeInTheDocument()
  expect(screen.getByRole('heading', backup)).toBeInTheDocument()
  expect(Object.keys(loadData(today).progress)).toEqual(['a1'])
})

test('asks which progress to keep', async () => {
  const cloud = createFakeCloud()
  const other = createData(today)
  other.progress = { a2: makeProgress(), a3: makeProgress() }
  cloud.stored = { data: serializeData(other), revision: 1 }
  renderApp(cloud)

  click('Google ile giriş yap')
  await screen.findByRole('heading', { name: 'Hangi ilerleme kalsın?' })
  fireEvent.click(screen.getByRole('radio', { name: /Hesabın/ }))
  click('Hesabındakini kullan')

  await waitFor(() => expect(Object.keys(loadData(today).progress)).toEqual(['a2', 'a3']))
})

test('deletes the account after a confirmation', async () => {
  const cloud = renderApp()
  click('Google ile giriş yap')
  await screen.findByText('ada@example.com')

  click('Hesabı sil')
  expect(screen.getByRole('heading', { name: 'Hesabı sil?' })).toHaveFocus()
  expect(cloud.stored).not.toBeNull()
  click('Hesabı sil')

  await waitFor(() => expect(cloud.stored).toBeNull())
  expect(await screen.findByRole('button', { name: 'Google ile giriş yap' })).toBeInTheDocument()
})

test('shows what is stored and returns to the settings', () => {
  renderApp()

  click('Gizlilik')
  expect(screen.getByRole('heading', { name: 'Gizlilik' })).toHaveFocus()
  click('Ayarlara dön')

  expect(screen.getByRole('button', { name: 'Gizlilik' })).toHaveFocus()
})
