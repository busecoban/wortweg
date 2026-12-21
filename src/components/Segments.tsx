import type { SetProgress } from '../logic/session'

export type Segment = 'open' | 'seen' | 'done' | 'correct' | 'wrong'

interface SegmentsProps {
  segments: Segment[]
  label: string
  large?: boolean
}

/** A bar with one segment for each card or word. */
export function Segments({ segments, label, large = false }: SegmentsProps) {
  return (
    <div
      className={large ? 'segments segments-large' : 'segments'}
      // The gaps take a quarter of the width, however many segments there are.
      style={{ columnGap: `${25 / segments.length}%` }}
      role="img"
      aria-label={label}
    >
      {segments.map((segment, index) => (
        <span key={index} className={`segment segment-${segment}`} />
      ))}
    </div>
  )
}

/**
 * Bright segments are words in box 3 or above, shown to the user as words they know well. The UI
 * never names the boxes, which mean nothing to the user. Dim segments are the other words asked
 * so far.
 */
export function SetSegments({ seen, advanced, total }: SetProgress) {
  return (
    <Segments
      segments={Array.from({ length: total }, (_, index) =>
        index < advanced ? 'done' : index < seen ? 'seen' : 'open',
      )}
      label={`${total} kelimeden ${seen} tanesi görüldü, ${advanced} tanesi iyi biliniyor`}
    />
  )
}

/** The first `done` of `total` segments are filled. */
export function fillSegments(done: number, total: number): Segment[] {
  return Array.from({ length: total }, (_, index) => (index < done ? 'done' : 'open'))
}
