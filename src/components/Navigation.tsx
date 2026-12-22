import { PracticeIcon, RouteIcon, TodayIcon, WordsIcon } from './icons'

export type Screen = 'home' | 'practice' | 'words' | 'route'

const ITEMS = [
  { screen: 'home', label: 'Bugün', Icon: TodayIcon },
  { screen: 'practice', label: 'Pratik', Icon: PracticeIcon },
  { screen: 'words', label: 'Kelimelerim', Icon: WordsIcon },
  { screen: 'route', label: 'Rota', Icon: RouteIcon },
] as const

interface NavigationProps {
  screen: Screen
  onChange: (screen: Screen) => void
  /** Cards left for today, shown on the first tab. */
  openCards: number
}

export function Navigation({ screen: current, onChange, openCards }: NavigationProps) {
  return (
    <nav className="navigation" aria-label="Ana menü">
      {ITEMS.map(({ screen, label, Icon }) => (
        <button
          key={screen}
          type="button"
          aria-current={screen === current ? 'page' : undefined}
          // The name stays the label; the count is read as a description.
          aria-describedby={screen === 'home' && openCards > 0 ? 'open-cards' : undefined}
          onClick={() => onChange(screen)}
        >
          <span className="nav-icon">
            <Icon />
            {screen === 'home' && openCards > 0 && (
              <span className="nav-badge" aria-hidden="true">
                {openCards}
              </span>
            )}
          </span>
          {label}
        </button>
      ))}
      {openCards > 0 && (
        <span id="open-cards" hidden>
          {openCards} kart kaldı
        </span>
      )}
    </nav>
  )
}
