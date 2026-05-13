import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

interface AuthContextType {
  isLoggedIn: boolean
  userEmail: string | null
  login: (email: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userEmail, setUserEmail] = useState<string | null>(() =>
    localStorage.getItem('auth_email')
  )

  const login = useCallback((email: string) => {
    localStorage.setItem('auth_email', email)
    setUserEmail(email)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('auth_email')
    setUserEmail(null)
  }, [])

  return (
    <AuthContext.Provider value={{ isLoggedIn: !!userEmail, userEmail, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
