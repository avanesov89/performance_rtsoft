import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

export type DataSource = 'mock' | 'kaiten'

export interface AppSettings {
  dataSource: DataSource
  kaitenUrl: string
  kaitenToken: string
  companyName: string
}

interface AppSettingsContextType extends AppSettings {
  update: (settings: Partial<AppSettings>) => void
}

const STORAGE_KEY = 'app_settings'

const defaultSettings: AppSettings = {
  dataSource: 'mock',
  kaitenUrl: '',
  kaitenToken: '',
  companyName: 'Моя компания',
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) }
  } catch {}
  return defaultSettings
}

const AppSettingsContext = createContext<AppSettingsContextType | null>(null)

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings)

  const update = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  return (
    <AppSettingsContext.Provider value={{ ...settings, update }}>
      {children}
    </AppSettingsContext.Provider>
  )
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext)
  if (!ctx) throw new Error('useAppSettings must be used within AppSettingsProvider')
  return ctx
}
