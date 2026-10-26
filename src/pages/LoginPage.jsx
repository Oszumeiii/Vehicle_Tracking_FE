import React from 'react'
import { AuthLayout } from '../layouts/AuthLayout'
import { AuthCardHeader } from '../features/auth/components/AuthCardHeader'
import { LoginForm } from '../features/auth/components/LoginForm'
import { AuthCardFooter } from '../features/auth/components/AuthCardFooter'

/**
 * Enterprise Forensic ALPR Login Page
 */
export function LoginPage({ onLoginSuccess }) {
  return (
    <AuthLayout>
      {/* Centered Card Container (rounded-2xl, clean clinical outline, white card) */}
      <div className="w-full max-w-[490px] bg-surface-container-lowest rounded-2xl border border-slate-200/80 custom-shadow-clinical relative z-10 transition-all duration-200 overflow-hidden">
        {/* Top Colored Status Line */}
        <div className="h-1.5 w-full bg-primary-container" />

        {/* Card Body */}
        <div className="p-space-lg sm:p-8 flex flex-col">
          <AuthCardHeader />
          <LoginForm onSuccess={onLoginSuccess} />
        </div>

        {/* Card Base Accent Footer */}
        <AuthCardFooter sessionId="SEC-88429-ALPR" stationId="CV-ALPR-04" />
      </div>
    </AuthLayout>
  )
}

export default LoginPage
