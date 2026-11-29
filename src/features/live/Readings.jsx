import { useState } from 'react'
import { formatNumber } from '../../lib/format'
import { changedPlaces, readingNote, splitReadings } from '../../lib/similar.js'
import { MaterialIcon } from '../../components/common/MaterialIcon'

/** A plate with the characters a reading changes highlighted. */
export function PlateText({ plate, changes }) {
  const changed = changedPlaces(changes)
  return (
    <span className="font-mono text-base font-semibold tracking-wide text-slate-900">
      {[...plate].map((character, index) => (
        <span key={index} className={changed.has(index) ? 'rounded-sm bg-amber-200 px-px text-amber-950' : undefined}>{character}</span>
      ))}
    </span>
  )
}

/**
 * The other readings of a plate, the first `limit` then the rest on request. aside(variant) is
 * the right-hand side of a row (where it was seen, actions); below(variant) opens under a row.
 */
export function ReadingList({ variants, limit = 5, aside, below }) {
  const [all, setAll] = useState(false)
  const { shown, rest } = splitReadings(variants, limit)
  const list = all ? variants : shown
  return (
    <ul className="flex flex-col">
      {list.map((variant) => (
        <li key={variant.plate} className="border-t border-slate-100 first:border-t-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
            <PlateText plate={variant.plate} changes={variant.changes} />
            <span className={variant.source === 'model' ? 'text-sm text-blue-800' : 'text-sm text-amber-800'}>{readingNote(variant)}</span>
            {aside && <span className="flex flex-wrap items-center gap-2 text-sm sm:ml-auto">{aside(variant)}</span>}
          </div>
          {below?.(variant)}
        </li>
      ))}
      {!all && rest.length > 0 && (
        <li className="border-t border-slate-100">
          <button type="button" onClick={() => setAll(true)} className="flex items-center gap-1 py-1.5 text-sm text-slate-600 hover:text-slate-900">
            <MaterialIcon name="expand_more" className="text-[18px]" />
            Xem thêm {formatNumber(rest.length)} cách đọc
          </button>
        </li>
      )}
    </ul>
  )
}
