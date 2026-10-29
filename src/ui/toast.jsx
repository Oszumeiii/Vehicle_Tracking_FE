import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { MaterialIcon } from '../components/common/MaterialIcon'

/** Toasts replace window.alert: useToast().success('...') / .error(err) / .info('...'). */
const ToastContext = createContext(null)

const STYLES = {
  success: ['check_circle', 'border-emerald-300 bg-emerald-50 text-emerald-900'],
  error: ['error', 'border-red-300 bg-red-50 text-red-900'],
  info: ['info', 'border-blue-300 bg-blue-50 text-blue-900'],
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
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[min(24rem,calc(100vw-2rem))]" aria-live="polite">
        {toasts.map(({ id, kind, message }) => {
          const [icon, style] = STYLES[kind]
          return (
            <div key={id} role={kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 p-3 rounded-xl border shadow-lg text-sm ${style}`}>
              <MaterialIcon name={icon} className="text-[18px] mt-0.5" />
              <span className="flex-1">{message}</span>
              <button type="button" aria-label="Đóng thông báo" onClick={() => dismiss(id)} className="opacity-60 hover:opacity-100 cursor-pointer">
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
