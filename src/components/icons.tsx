import type { ReactNode } from 'react'

/** Without a label the icon is decorative and hidden from screen readers. */
function Icon({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {children}
    </svg>
  )
}

export function CheckIcon({ label }: { label?: string }) {
  return (
    <Icon label={label}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  )
}

export function CrossIcon({ label }: { label?: string }) {
  return (
    <Icon label={label}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  )
}

export function RepeatIcon() {
  return (
    <Icon>
      <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4" />
    </Icon>
  )
}

export function TodayIcon() {
  return (
    <Icon>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4" />
    </Icon>
  )
}

export function PracticeIcon() {
  return (
    <Icon>
      <path d="M7 6v12M17 6v12M3.5 9.5v5M20.5 9.5v5M7 12h10" />
    </Icon>
  )
}

export function RouteIcon() {
  return (
    <Icon>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </Icon>
  )
}

export function SettingsIcon() {
  return (
    <Icon>
      <path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
      <circle cx="16" cy="8" r="2.5" />
      <circle cx="8" cy="16" r="2.5" />
    </Icon>
  )
}

export function WordsIcon() {
  return (
    <Icon>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
      <path d="M5 17a3 3 0 0 1 3-3h11" />
    </Icon>
  )
}

export function BackIcon() {
  return (
    <Icon>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  )
}

export function SearchIcon() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </Icon>
  )
}
