import { vi } from 'vitest'

interface StubVoice {
  lang: string
  localService?: boolean
  default?: boolean
}

/** Replaces the speech synthesis, which the test environment does not have. */
export function stubSpeech(voices: (string | StubVoice)[] = ['de-DE']) {
  const speak = vi.fn<(utterance: { text: string; voice: unknown }) => void>()
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => voices.map((voice) => (typeof voice === 'string' ? { lang: voice } : voice)),
    cancel: vi.fn(),
    speak,
  })
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = ''
      voice: unknown = null
      text: string
      constructor(text: string) {
        this.text = text
      }
    },
  )
  return {
    spoken: () => speak.mock.calls.map(([utterance]) => utterance.text),
    usedVoice: () => speak.mock.calls.at(-1)?.[0].voice,
  }
}
