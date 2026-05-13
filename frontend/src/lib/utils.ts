import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export interface ScoreStyle {
  color: string
  bg: string
  border: string
  glow: string
  label: string
}

export function getScoreStyle(
  normalizedValue: number | null | undefined,
  isReliable: boolean | undefined
): ScoreStyle {
  if (normalizedValue == null || !isReliable) {
    return { color: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-300', glow: '', label: 'Нет данных' }
  }
  if (normalizedValue >= 80) return { color: 'text-success', bg: 'bg-success/10', border: 'border-success/30', glow: 'score-glow-green', label: 'Высокая' }
  if (normalizedValue >= 60) return { color: 'text-info', bg: 'bg-info/10', border: 'border-info/30', glow: 'score-glow-blue', label: 'Нормальная' }
  if (normalizedValue >= 40) return { color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30', glow: 'score-glow-yellow', label: 'Зона внимания' }
  return { color: 'text-danger', bg: 'bg-danger/10', border: 'border-danger/30', glow: 'score-glow-red', label: 'Низкая' }
}

export function getTaskStatus(deadline: string, closedAt: string | null) {
  if (!closedAt) {
    const now = new Date()
    const dl = new Date(deadline)
    if (now > dl) return { label: 'Просрочена', color: 'text-danger', bg: 'bg-danger/10' }
    return { label: 'Открыта', color: 'text-text-muted', bg: 'bg-surface-2' }
  }
  if (new Date(closedAt) <= new Date(deadline)) {
    return { label: 'В срок', color: 'text-success', bg: 'bg-success/10' }
  }
  return { label: 'Просрочено', color: 'text-danger', bg: 'bg-danger/10' }
}

export const METRIC_LABELS: Record<string, string> = {
  estimate_accuracy: 'Точность оценки',
  rework_ratio: 'Возвраты',
  deadline_hit_ratio: 'Дедлайны',
}

export const METRIC_SUMMARY_LABELS: Record<string, string> = {
  estimate_accuracy: 'Точность оценок',
  rework_ratio: 'Качество работы',
  deadline_hit_ratio: 'Соблюдение сроков',
}

export interface ScoreStatus {
  label: string
  shortLabel: string
  color: string
  bg: string
  border: string
}

export function getScoreStatus(
  value: number | null | undefined,
  isReliable?: boolean
): ScoreStatus {
  if (value == null || isReliable === false) {
    return { label: 'Нет данных', shortLabel: 'Нет данных', color: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-300' }
  }
  if (value >= 80) return { label: 'Высокая эффективность', shortLabel: 'Высокая', color: 'text-success', bg: 'bg-success/10', border: 'border-success/30' }
  if (value >= 60) return { label: 'Нормальная эффективность', shortLabel: 'Нормально', color: 'text-info', bg: 'bg-info/10', border: 'border-info/30' }
  if (value >= 40) return { label: 'Зона внимания', shortLabel: 'Внимание', color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' }
  return { label: 'Низкая эффективность', shortLabel: 'Низкая', color: 'text-danger', bg: 'bg-danger/10', border: 'border-danger/30' }
}
