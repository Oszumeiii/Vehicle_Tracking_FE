import React, { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext } from './AuthContext'
import { authService } from '../services/authService'
import { refreshAssetToken } from '../../../lib/http.js'

const ASSET_CHECK_MS = 5 * 60000

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(() => authService.getCurrentSession())
  // Image and video URLs need the asset token: render the app once it is there (or failed).
  const [assetsFor, setAssetsFor] = useState(null)
  const token = session?.token || null

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false
    const refresh = () => refreshAssetToken().catch(() => {}).finally(() => { if (!cancelled) setAssetsFor(token) })
    refresh()
    const timer = setInterval(refresh, ASSET_CHECK_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [token])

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

  return <AuthContext.Provider value={value}>{token && assetsFor !== token ? null : children}</AuthContext.Provider>
}

export default AuthProvider
