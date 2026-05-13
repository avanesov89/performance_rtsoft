import { getScoreStyle } from '../lib/utils'

interface Props {
  normalizedValue: number | null | undefined
  isReliable: boolean | undefined
  size?: 'sm' | 'md' | 'lg'
}

export default function ScoreBadge({ normalizedValue, isReliable, size = 'md' }: Props) {
  const style = getScoreStyle(normalizedValue, isReliable)

  const sizes = {
    sm: 'text-sm px-2.5 py-0.5',
    md: 'text-base px-3 py-1',
    lg: 'text-4xl px-5 py-3 font-mono',
  }

  return (
    <span
      className={`inline-flex items-center rounded-lg border font-mono font-semibold ${style.color} ${style.bg} ${style.border} ${style.glow} ${sizes[size]}`}
    >
      {normalizedValue != null && isReliable ? Math.round(normalizedValue) : '—'}
    </span>
  )
}
