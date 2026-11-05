import React from 'react'
import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './features/auth/context/AuthProvider'
import { queryClient } from './app/queryClient'
import { router } from './app/router'
import { ToastProvider } from './ui'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled React Error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-6">
          <div role="alert" className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
            <h1 className="text-lg font-semibold text-slate-900">Trang gặp lỗi và không hiển thị được</h1>
            <p className="mt-1 text-sm text-slate-500">Tải lại trang để thử lại. Nếu lỗi lặp lại, gửi nội dung dưới đây cho người quản trị.</p>
            <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700">{this.state.error?.message || 'Lỗi không xác định.'}</p>
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload() }}
              className="mt-4 inline-flex h-9 items-center rounded-md bg-blue-600 px-3.5 text-base font-medium text-white hover:bg-blue-700"
            >
              Tải lại trang
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
