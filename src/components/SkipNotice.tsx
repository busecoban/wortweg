import type { Ref } from 'react'
import type { Word } from '../types'
import { WordLabel } from './WordLabel'

interface SkipNoticeProps {
  ref: Ref<HTMLDivElement>
  /** The word that was just skipped as already known. */
  word?: Word
  isUndone: boolean
  onUndo: () => void
}

/** Says that the last word was skipped and takes that back, without a page of its own. */
export function SkipNotice({ ref, word, isUndone, onUndo }: SkipNoticeProps) {
  return (
    // Stays in place between cards, so that screen readers announce the text when it appears.
    <div ref={ref} className="skip-notice-region" role="status" tabIndex={-1}>
      {word && (
        <div className="panel skip-notice">
          <p>
            <WordLabel word={word} />{' '}
            {isUndone ? 'geri alındı, normal öğreneceksin.' : 'Kutu 4’e geçti.'}
          </p>
          {!isUndone && (
            <button type="button" className="text-button" onClick={onUndo}>
              Geri al
            </button>
          )}
        </div>
      )}
    </div>
  )
}
