import { CrossIcon } from './icons'
import { fillSegments, Segments } from './Segments'

interface SessionHeaderProps {
  answered: number
  total: number
  closeLabel: string
  /** Read out instead of the count of answered cards. */
  label?: string
  onClose: () => void
}

/** The close button and the progress bar above a question. */
export function SessionHeader({ answered, total, closeLabel, label, onClose }: SessionHeaderProps) {
  return (
    <header className="session-header">
      <button type="button" className="icon-button" aria-label={closeLabel} onClick={onClose}>
        <CrossIcon />
      </button>
      <Segments
        segments={fillSegments(answered, total)}
        label={label ?? `${total} karttan ${answered} tanesi cevaplandı`}
      />
    </header>
  )
}
