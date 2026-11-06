// Server disk usage (GET /system/storage).

/**
 * 'low' when below the guard (live paused, uploads refused), 'warn' within 1.5x of it,
 * else 'ok'. Without a guard or a reading, 'ok'.
 */
export function storageLevel({ free_bytes: free, min_free_bytes: floor }) {
  if (!floor || free == null) return 'ok'
  if (free < floor) return 'low'
  if (free < floor * 1.5) return 'warn'
  return 'ok'
}
