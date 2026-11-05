import { useEffect } from 'react'

const typing = (target) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * Runs `handler` for a single key (e.g. '/', 'ArrowLeft', ' ') unless the user is typing in a field
 * or a modal dialog is open. Return false from the handler to let the browser default happen.
 */
export function useShortcut(key, handler, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined
    const onKey = (event) => {
      if (event.key !== key || event.ctrlKey || event.metaKey || event.altKey || typing(event.target)) return
      if (document.querySelector('dialog[open]')) return
      if (handler(event) !== false) event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [key, handler, enabled])
}
