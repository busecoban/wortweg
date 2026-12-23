import { createContext } from 'react'

/** The signed-in user's email, for the settings button of every tab. */
export const AccountEmailContext = createContext<string | undefined>(undefined)
