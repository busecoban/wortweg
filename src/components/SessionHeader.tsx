import { CrossIcon } from './icons'
import { fillSegments, Segments } from './Segments'

interface SessionHeaderProps {
  answered: number
  total: number
  closeLabel: string
  onClose: () => void
}

/** The close button and the progress bar above a question. */
export function SessionHeader({ answered, total, closeLabel, onClose }: SessionHeaderProps) {
  return (
    <header className="session-header">
      <button type="button" className="icon-button" aria-label={closeLabel} onClick={onClose}>
        <CrossIcon />
      </button>
      <Segments
        segments={fillSegments(answered, total)}
        label={`${total} karttan ${answered} tanesi cevaplandı`}
      />
    </header>
  )
}
