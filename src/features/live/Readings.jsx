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
            <span className="text-sm text-amber-800">{readingNote(variant)}</span>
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

const percent = (value) => `${Math.round(value * 1000) / 10}%`.replace('.', ',')

/**
 * The plates a blurry read could be (similar API with result_id: reading + candidates): its
 * characters with how sure the model was, the unsure ones (at most 3) with their options, then
 * every combination most likely first (3 unsure characters: the 10 most likely of 27).
 * aside(candidate) is the right-hand side of a row. Nothing when every character is sure.
 */
export function CandidateList({ data, aside }) {
  const reading = data?.reading
  if (!reading || !data.candidates?.length) return null
  const unsure = new Map(reading.positions.map((position) => [position.index, position.options]))
  const shown = data.candidates.length < data.candidate_total ? `top ${data.candidates.length}/${data.candidate_total}` : `${data.candidates.length} biển`
  return (
    <div className="flex flex-col gap-2" aria-label="Ứng viên biển mờ">
      <p className="text-sm font-medium text-slate-700">
        <span className="inline-flex h-6 items-center rounded-md bg-violet-50 px-2 text-xs font-medium text-violet-700">Ứng viên biển mờ</span>{' '}
        <span className="font-normal text-slate-500">{reading.positions.length} ký tự chưa chắc · {shown}</span>
      </p>
      <div className="flex flex-wrap gap-1">
        {[...reading.plate].map((character, index) => {
          const options = unsure.get(index)
          return (
            <div key={index} className={`flex min-w-[2.75rem] flex-col items-center rounded-md border px-1 py-1 ${options ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
              {(options || [{ char: character, probability: reading.scores?.[index] }]).map((option) => (
                <span key={option.char} className="flex items-baseline gap-1 leading-tight">
                  <span className={`font-mono font-semibold ${option.char === character ? 'text-base text-slate-900' : 'text-sm text-slate-600'}`}>{option.char}</span>
                  {Number.isFinite(option.probability) && <span className="text-[11px] text-slate-500 tabular">{percent(option.probability)}</span>}
                </span>
              ))}
            </div>
          )
        })}
      </div>
      <ul className="flex flex-col">
        {data.candidates.map((candidate, index) => (
          <li key={candidate.plate} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 py-1.5 first:border-t-0">
            <span className="w-5 text-right text-sm text-slate-400 tabular">{index + 1}</span>
            <PlateText plate={candidate.plate} changes={candidate.changes} />
            <span className="text-sm font-medium text-violet-700 tabular">{percent(candidate.probability)}</span>
            {aside && <span className="flex flex-wrap items-center gap-2 text-sm sm:ml-auto">{aside(candidate)}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
