import React, { useState, useEffect } from 'react'
import { AuthContext } from './AuthContext'
import { authService } from '../services/authService'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getCurrentSession())

  useEffect(() => {
    const handleUnauthorized = () => {
      authService.logout()
      setSession(null)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = async (credentials) => {
    const newSession = await authService.login(credentials)
    setSession(newSession)
    return newSession
  }

  const logout = () => {
    authService.logout()
    setSession(null)
  }

  const value = {
    session,
    user: session?.user || null,
    token: session?.token || null,
    isAuthenticated: Boolean(session?.token),
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
