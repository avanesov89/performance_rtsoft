import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'

const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]

function getPeriodBoundsForDate(date: Date): { periodStart: Date; periodEnd: Date; label: string } {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const periodStart = new Date(Date.UTC(year, month, 1))
  const periodEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999))
  const label = `${MONTH_NAMES[month]} ${year}`
  return { periodStart, periodEnd, label }
}

export async function findOrCreatePeriodForDate(date: Date) {
  const { periodStart, periodEnd, label } = getPeriodBoundsForDate(date)

  const existing = await prisma.reportingPeriod.findFirst({
    where: {
      periodStart: periodStart,
      periodType: 'month',
    },
  })

  if (existing) return existing

  return prisma.reportingPeriod.create({
    data: {
      id: uuidv4(),
      periodType: 'month',
      periodStart,
      periodEnd,
      label,
      isClosed: false,
    },
  })
}

export async function getOrCreateCurrentPeriod() {
  return findOrCreatePeriodForDate(new Date())
}

export async function getAllPeriods() {
  const now = new Date()
  const periods = await prisma.reportingPeriod.findMany({
    orderBy: { periodStart: 'desc' },
  })

  return periods.map((p) => ({
    id: p.id,
    label: p.label,
    periodStart: p.periodStart.toISOString().split('T')[0],
    periodEnd: p.periodEnd.toISOString().split('T')[0],
    isClosed: p.isClosed,
    isCurrent: p.periodStart <= now && now <= p.periodEnd,
  }))
}

export async function closePeriod(periodId: string) {
  const period = await prisma.reportingPeriod.findUnique({ where: { id: periodId } })
  if (!period) throw Object.assign(new Error('Период не найден'), { status: 404 })

  const now = new Date()
  if (period.periodEnd >= now) {
    throw Object.assign(new Error('Нельзя закрыть период, который ещё не завершился'), { status: 400 })
  }

  if (period.isClosed) {
    throw Object.assign(new Error('Период уже закрыт'), { status: 400 })
  }

  // Вызываем recalculateAll через динамический импорт, чтобы избежать циклической зависимости
  const { recalculateAll } = await import('./metricsService')
  await recalculateAll(periodId)

  return prisma.reportingPeriod.update({
    where: { id: periodId },
    data: { isClosed: true },
  })
}
