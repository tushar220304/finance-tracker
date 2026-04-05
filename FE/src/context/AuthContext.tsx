import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { api, isLoggedIn, logout } from '@/lib/api'

interface User {
  id: number
  username: string
  email: string
  roles: { id: number; name: string; permissions: { id: number; codename: string }[] }[]
  permissions: string[]
}

interface AuthCtx {
  user: User | null
  loading: boolean
  refreshUser: () => Promise<void>
  isAdmin: boolean
  hasPerm: (perm: string) => boolean
}

const AuthContext = createContext<AuthCtx>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  isAdmin: false,
  hasPerm: () => false,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = async () => {
    if (!isLoggedIn()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await api('/accounts/me/')
      if (res.ok) {
        const data = await res.json()
        setUser(data)
      } else {
        logout()
      }
    } catch {
      logout()
    }
    setLoading(false)
  }

  useEffect(() => {
    refreshUser()
  }, [])

  const isAdmin = user?.roles.some(r => r.name === 'admin') ?? false

  const hasPerm = (perm: string) => {
    if (!user) return false
    const perms = user.permissions
    if (perms.includes(perm)) return true
    const resource = perm.split('.')[0]
    return perms.includes(`${resource}.*`)
  }

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, isAdmin, hasPerm }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
