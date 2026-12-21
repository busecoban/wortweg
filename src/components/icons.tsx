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
