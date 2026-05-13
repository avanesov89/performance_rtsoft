import { useState } from 'react'
import { Activity, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Введите e-mail и пароль')
      return
    }
    setLoading(true)
    await new Promise((r) => setTimeout(r, 500))
    login(email.trim())
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-accent/20 border border-accent/30 flex items-center justify-center">
            <Activity size={18} className="text-accent" />
          </div>
          <span className="font-syne font-bold text-text-primary tracking-tight text-2xl">
            Performance<span className="text-accent">.</span>
          </span>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-8 shadow-sm animate-fade-in">
          <h1 className="font-syne font-bold text-text-primary text-xl mb-1">Добро пожаловать</h1>
          <p className="text-text-muted text-sm mb-6">Войдите в систему для продолжения</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                E-mail
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted/50 pointer-events-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  placeholder="you@company.com"
                  autoComplete="email"
                  className="w-full bg-bg border border-border text-text-primary text-sm rounded-xl px-4 py-2.5 pl-9 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-text-muted/40"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                Пароль
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted/50 pointer-events-none"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-bg border border-border text-text-primary text-sm rounded-xl px-4 py-2.5 pl-9 pr-10 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-text-muted/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted/60 hover:text-text-muted transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-danger bg-danger/5 border border-danger/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-accent text-white font-semibold text-sm rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-1"
            >
              {loading ? 'Вход...' : 'Войти'}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => alert('Обратитесь к администратору системы')}
                className="text-xs text-text-muted hover:text-accent transition-colors"
              >
                Забыли пароль?
              </button>
            </div>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted/40 mt-6">
          Performance Tracker · внутренняя система
        </p>
      </div>
    </div>
  )
}
