import { useState } from 'react'
import { Settings, Plug, Database, Check, Eye, EyeOff, Building2, Info } from 'lucide-react'
import { useAppSettings, DataSource } from '../context/AppSettingsContext'

export default function Admin() {
  const { dataSource, kaitenUrl, kaitenToken, companyName, update } = useAppSettings()

  const [localUrl, setLocalUrl] = useState(kaitenUrl)
  const [localToken, setLocalToken] = useState(kaitenToken)
  const [localCompany, setLocalCompany] = useState(companyName)
  const [showToken, setShowToken] = useState(false)
  const [savedKaiten, setSavedKaiten] = useState(false)
  const [savedDisplay, setSavedDisplay] = useState(false)

  const saveKaiten = () => {
    update({ kaitenUrl: localUrl.trim(), kaitenToken: localToken.trim() })
    setSavedKaiten(true)
    setTimeout(() => setSavedKaiten(false), 2000)
  }

  const saveDisplay = () => {
    update({ companyName: localCompany.trim() || 'Моя компания' })
    setSavedDisplay(true)
    setTimeout(() => setSavedDisplay(false), 2000)
  }

  const toggleSource = (src: DataSource) => update({ dataSource: src })

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-syne text-2xl font-bold text-text-primary">Администрирование</h1>
        <p className="text-sm text-text-muted mt-0.5">Настройки системы и подключений</p>
      </div>

      <Section title="Источник данных" icon={<Database size={15} />}>
        <p className="text-sm text-text-muted">
          Выберите, откуда брать данные о задачах сотрудников.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <SourceCard
            active={dataSource === 'mock'}
            title="Моковые данные"
            description="Локальная SQLite с тестовыми данными. Работает без внешних сервисов."
            onClick={() => toggleSource('mock')}
          />
          <SourceCard
            active={dataSource === 'kaiten'}
            title="Kaiten"
            description="Реальные задачи через Kaiten API. Требует настройки ниже."
            onClick={() => toggleSource('kaiten')}
          />
        </div>
        {dataSource === 'kaiten' && !kaitenUrl && (
          <div className="flex items-center gap-2 text-xs text-warning bg-warning/5 border border-warning/20 rounded-xl px-4 py-3">
            <span className="shrink-0">⚠</span>
            Укажите URL пространства и токен Kaiten в разделе ниже
          </div>
        )}
        {dataSource === 'kaiten' && kaitenUrl && (
          <div className="flex items-center gap-2 text-xs text-success bg-success/5 border border-success/20 rounded-xl px-4 py-3">
            <Check size={13} className="shrink-0" />
            Подключение к <span className="font-mono">{kaitenUrl}</span>
          </div>
        )}
      </Section>

      <Section title="Подключение к Kaiten API" icon={<Plug size={15} />}>
        <p className="text-sm text-text-muted">
          Токен API можно создать в разделе «Настройки профиля → API» в Kaiten.
        </p>
        <div className="space-y-3">
          <Field label="URL пространства">
            <input
              type="url"
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
              placeholder="https://your-company.kaiten.ru"
              className="w-full bg-bg border border-border text-text-primary text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-text-muted/40"
            />
          </Field>
          <Field label="API Token">
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={localToken}
                onChange={(e) => setLocalToken(e.target.value)}
                placeholder="••••••••••••••••••••"
                className="w-full bg-bg border border-border text-text-primary text-sm rounded-xl px-4 py-2.5 pr-10 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-text-muted/40"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted/60 hover:text-text-muted transition-colors"
              >
                {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </Field>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-text-muted/50">Хранится в localStorage браузера</p>
          <SaveButton onClick={saveKaiten} saved={savedKaiten} />
        </div>
      </Section>

      <Section title="Отображение" icon={<Building2 size={15} />}>
        <Field label="Название компании">
          <input
            type="text"
            value={localCompany}
            onChange={(e) => setLocalCompany(e.target.value)}
            placeholder="Моя компания"
            className="w-full bg-bg border border-border text-text-primary text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all placeholder:text-text-muted/40"
          />
        </Field>
        <div className="flex items-center justify-between">
          <p className="text-xs text-text-muted/50">Отображается в заголовке дашборда</p>
          <SaveButton onClick={saveDisplay} saved={savedDisplay} />
        </div>
      </Section>

      <Section title="О системе" icon={<Info size={15} />}>
        <div className="space-y-0">
          {[
            { label: 'Версия', value: 'v0.3.3' },
            { label: 'Бэкенд', value: 'Node.js + Express + Prisma + SQLite' },
            { label: 'Фронтенд', value: 'React 18 + Vite + TanStack Query' },
            { label: 'Порт API', value: 'localhost:3001' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2.5 border-b border-border/60 last:border-0">
              <span className="text-sm text-text-muted">{label}</span>
              <span className="font-mono text-xs text-text-primary bg-surface-2 border border-border px-2 py-0.5 rounded">
                {value}
              </span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
      <h2 className="font-syne font-semibold text-text-primary text-sm flex items-center gap-2">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">{label}</label>
      {children}
    </div>
  )
}

function SourceCard({
  active, title, description, onClick,
}: {
  active: boolean; title: string; description: string; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-4 rounded-xl border-2 transition-all ${
        active
          ? 'bg-accent/5 border-accent/40 ring-1 ring-accent/20'
          : 'bg-surface-2/50 border-border hover:border-border-2'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className={`text-sm font-semibold ${active ? 'text-accent' : 'text-text-primary'}`}>
          {title}
        </span>
        {active && <Check size={14} className="text-accent" />}
      </div>
      <p className="text-xs text-text-muted leading-relaxed">{description}</p>
    </button>
  )
}

function SaveButton({ onClick, saved }: { onClick: () => void; saved: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm rounded-lg border transition-all ${
        saved
          ? 'bg-success/10 text-success border-success/30'
          : 'bg-accent/10 text-accent border-accent/20 hover:bg-accent/20'
      }`}
    >
      {saved ? (
        <>
          <Check size={13} /> Сохранено
        </>
      ) : (
        'Сохранить'
      )}
    </button>
  )
}
