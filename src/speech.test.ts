import { afterEach, describe, expect, test, vi } from 'vitest'
import { speakGerman } from './speech'
import { stubSpeech } from './speechStub'

afterEach(() => vi.unstubAllGlobals())

describe('speakGerman', () => {
  test('uses a German voice', () => {
    const speech = stubSpeech(['en-US', 'de-DE'])

    speakGerman('das Haus')

    expect(speech.spoken()).toEqual(['das Haus'])
  })

  test('prefers a voice on the device, which works offline', () => {
    const online = { lang: 'de-DE', localService: false, default: true }
    const local = { lang: 'de-DE', localService: true }
    const speech = stubSpeech([online, local])

    speakGerman('das Haus')

    expect(speech.usedVoice()).toEqual(local)
  })

  test('still speaks while the list of voices is not there yet', () => {
    const speech = stubSpeech([])

    speakGerman('das Haus')

    expect(speech.spoken()).toEqual(['das Haus'])
  })

  test('says nothing on a device without a German voice', () => {
    const speech = stubSpeech(['en-US', 'tr-TR'])

    speakGerman('das Haus')

    expect(speech.spoken()).toEqual([])
  })

  test('does nothing without speech synthesis', () => {
    expect(() => speakGerman('das Haus')).not.toThrow()
  })
})
