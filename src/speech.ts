/**
 * Pronounces German text with the voice of the device, which also works offline. Says nothing
 * if the device has no speech synthesis, or has voices but no German one.
 */
export function speakGerman(text: string): void {
  if (!('speechSynthesis' in window)) return
  const voices = window.speechSynthesis.getVoices()
  const germanVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith('de'))
  // A voice on the device works offline; the default one is usually the most natural.
  const german =
    germanVoices.find((voice) => voice.localService && voice.default) ??
    germanVoices.find((voice) => voice.localService) ??
    germanVoices[0]
  // Some browsers list their voices late; an empty list does not mean that there is none.
  if (voices.length > 0 && !german) return

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'de-DE'
  if (german) utterance.voice = german
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}
