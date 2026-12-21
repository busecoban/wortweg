export type Segment = 'open' | 'done' | 'correct' | 'wrong'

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

/** The first `done` of `total` segments are filled. */
export function fillSegments(done: number, total: number): Segment[] {
  return Array.from({ length: total }, (_, index) => (index < done ? 'done' : 'open'))
}
