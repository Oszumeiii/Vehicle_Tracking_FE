import React, { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext } from './AuthContext'
import { authService } from '../services/authService'

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(() => authService.getCurrentSession())

  useEffect(() => {
    const handleUnauthorized = () => {
      authService.logout()
      queryClient.clear()
      setSession(null)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [queryClient])

  const login = async (credentials) => {
    const newSession = await authService.login(credentials)
    setSession(newSession)
    return newSession
  }

  const logout = () => {
    authService.logout()
    // Cached data belongs to the previous account.
    queryClient.clear()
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
