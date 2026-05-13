interface TrendBadgeProps {
  value: number | null | undefined
  className?: string
}

export default function TrendBadge({ value, className = '' }: TrendBadgeProps) {
  if (value == null) return null

  const isUp = value > 0
  const isDown = value < 0
  const color = isUp ? 'text-success' : isDown ? 'text-danger' : 'text-text-muted'
  const arrow = isUp ? '↑' : isDown ? '↓' : '→'
  const label = isUp ? `+${value}` : `${value}`

  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-xs font-semibold ${color} ${className}`}>
      {arrow} {label}
    </span>
  )
}
