import { useContext, useEffect, useRef, type ReactNode } from 'react'
import { AccountEmailContext } from '../accountContext'
import { PersonIcon } from './icons'

interface ScreenHeaderProps {
  title: ReactNode
  aside?: ReactNode
  /** Moves the focus to the heading, because the button that had it is gone. */
  focus?: boolean
  onSettings: () => void
}

/** The heading of a tab, with the way to the settings. */
export function ScreenHeader({ title, aside, focus = false, onSettings }: ScreenHeaderProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const email = useContext(AccountEmailContext)

  useEffect(() => {
    if (focus) heading.current?.focus()
  }, [focus])

  return (
    <header className="screen-header">
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <div className="screen-header-end">
        {aside && <span>{aside}</span>}
        <button
          type="button"
          className="icon-button"
          aria-label={email ? 'Hesap ve ayarlar' : 'Ayarlar'}
          onClick={onSettings}
        >
          {/* The first letter and not the Google photo: the app loads no outside images. */}
          {email ? (
            <span className="account-initial" aria-hidden="true">
              {email[0].toUpperCase()}
            </span>
          ) : (
            <PersonIcon />
          )}
        </button>
      </div>
    </header>
  )
}
