// Playing a camera as video: where a looped demo file should be so it matches recognition.

/**
 * Second of the looped demo file the live process is at `now`: it reported reaching stream
 * time `position_seconds` at `position_at`, and the file replays at real speed. null if unknown.
 */
export function demoTarget({ position_seconds: position, position_at: at, duration, loop = true }, now = Date.now()) {
  const seconds = Number(position)
  const length = Number(duration)
  const reported = Date.parse(at)
  if (position == null || !Number.isFinite(seconds) || !(length > 0) || !Number.isFinite(reported)) return null
  const ahead = seconds + Math.max(0, now - reported) / 1000
  // An uploaded video played once stops at its end instead of wrapping around.
  if (loop === false) return Math.min(Math.max(ahead, 0), length)
  const value = ahead % length
  return value < 0 ? value + length : value
}

/** Distance between two positions on a loop of `duration` seconds (0.5 and 59.5 of 60 are 1 s apart). */
export function loopDistance(a, b, duration) {
  const gap = Math.abs(a - b) % duration
  return Math.min(gap, duration - gap)
}

/**
 * How many seconds a paused viewer is behind the recognition position `target` (never negative).
 * On a looped file a viewer at 59 s with recognition already at 1 s of the next pass is 2 s behind.
 */
export function secondsBehind(current, target, duration, loop = true) {
  if (!Number.isFinite(current) || !Number.isFinite(target)) return null
  let behind = target - current
  if (loop !== false && duration > 0 && behind < 0 && -behind > duration / 2) behind += duration
  return Math.max(0, behind)
}

/**
 * Where a step of `delta` seconds from `current` lands, kept within [start, end]: a viewer can go
 * back through what is buffered or recorded but not ahead of what recognition has reached.
 */
export function stepWithin(current, delta, start, end) {
  const low = Number.isFinite(start) ? start : 0
  const high = Number.isFinite(end) ? Math.max(end, low) : Infinity
  return Math.min(high, Math.max(low, current + delta))
}

/** The demo position from a session's live stats (sent every couple of seconds), or null. */
export function demoPositionFromStats(stats) {
  if (!stats) return null
  return { position_seconds: stats.position_seconds, position_at: stats.time, duration: stats.source_duration }
}
