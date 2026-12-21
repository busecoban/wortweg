import { useSyncExternalStore } from 'react'
import { toLocalDate } from './logic/dates'
import type { LocalDate } from './types'

const CHECK_INTERVAL = 60_000

/** Today's date. Also changes at midnight and when the app is reopened on another day. */
export function useToday(): LocalDate {
  return useSyncExternalStore(subscribe, () => toLocalDate(new Date()))
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, CHECK_INTERVAL)
  document.addEventListener('visibilitychange', onChange)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
  }
}
