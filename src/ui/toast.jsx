import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'

/** Toasts replace window.alert: useToast().success('...') / .error(err) / .info('...'). */
const ToastContext = createContext(null)

const STYLES = {
  success: ['check_circle', 'text-emerald-600'],
  error: ['error', 'text-red-600'],
  info: ['info', 'text-blue-600'],
}

let nextId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), [])
  const push = useCallback(
    (kind, message, timeout = 4000) => {
      const id = ++nextId
      setToasts((list) => [...list.slice(-4), { id, kind, message }])
      if (timeout) setTimeout(() => dismiss(id), timeout)
    },
    [dismiss],
  )
  const api = useMemo(
    () => ({
      success: (message) => push('success', message),
      error: (error) => push('error', error?.message || String(error), 7000),
      info: (message) => push('info', message),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map(({ id, kind, message }) => {
          const [icon, style] = STYLES[kind]
          return (
            <div key={id} role={kind === 'error' ? 'alert' : 'status'} className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-base text-slate-800 shadow-lg">
              <MaterialIcon name={icon} className={`mt-0.5 text-[16px] ${style}`} />
              <span className="min-w-0 flex-1 break-words">{message}</span>
              <button type="button" aria-label="Đóng thông báo" onClick={() => dismiss(id)} className="-m-1 rounded p-1 text-slate-400 hover:text-slate-700">
                <MaterialIcon name="close" className="text-[16px]" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within a ToastProvider')
  return context
}
