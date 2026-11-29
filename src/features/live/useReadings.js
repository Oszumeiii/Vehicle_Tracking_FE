import { useEffect, useState } from 'react'
import { similarPlates } from '../../api/live.js'

/**
 * The readings of one plate in a scope ({ cameraId } or { jobId }, plus resultId for the model's
 * own alternatives of that read). null while loading; { error } when the request failed.
 */
export function useReadings(plate, scope) {
  const [state, setState] = useState({ key: '', data: null, error: null })
  const key = JSON.stringify([plate, scope])
  useEffect(() => {
    if (!plate || plate.length < 5) return undefined
    let cancelled = false
    similarPlates(plate, scope)
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => { cancelled = true }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- key covers plate and scope
  if (!plate || plate.length < 5) return { data: null, error: null, short: true }
  return state.key === key ? state : { data: null, error: null }
}
