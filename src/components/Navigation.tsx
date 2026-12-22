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
}

export function Navigation({ screen: current, onChange }: NavigationProps) {
  return (
    <nav className="navigation" aria-label="Ana menü">
      {ITEMS.map(({ screen, label, Icon }) => (
        <button
          key={screen}
          type="button"
          aria-current={screen === current ? 'page' : undefined}
          onClick={() => onChange(screen)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  )
}
