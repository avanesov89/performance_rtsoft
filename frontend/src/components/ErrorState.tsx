import { ServerCrash, RefreshCw } from 'lucide-react'

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  compact?: boolean
}

export default function ErrorState({
  title = 'Сервер недоступен',
  description = 'Не удалось загрузить данные. Проверьте, запущен ли бэкенд на порту 3001.',
  onRetry,
  compact = false,
}: ErrorStateProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 p-4 bg-danger/5 border border-danger/20 rounded-xl">
        <ServerCrash size={16} className="text-danger shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary">{title}</p>
          <p className="text-xs text-text-muted mt-0.5">{description}</p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="shrink-0 p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-2 rounded-lg transition-colors"
          >
            <RefreshCw size={14} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="border border-danger/20 bg-danger/5 rounded-2xl p-12 text-center">
      <div className="w-12 h-12 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center mx-auto mb-4">
        <ServerCrash size={20} className="text-danger" />
      </div>
      <p className="font-syne font-semibold text-text-primary text-sm mb-1.5">{title}</p>
      <p className="text-text-muted text-xs leading-relaxed max-w-xs mx-auto">{description}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors"
        >
          <RefreshCw size={12} />
          Попробовать снова
        </button>
      )}
    </div>
  )
}
