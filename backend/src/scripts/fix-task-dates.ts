import prisma from '../lib/prisma'
import { calculateAllMetricsForEmployee } from '../services/metricsService'

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomDate(year: number, month: number): Date {
  const daysInMonth = new Date(year, month, 0).getDate()
  const day = randomInt(1, daysInMonth)
  return new Date(year, month - 1, day, 0, 0, 0, 0)
}

// closedAt: null (open) | ≤ deadline (in time) | > deadline (late)
function generateClosure(deadline: Date, openChance: number): { closedAt: Date | null; isCompletedInTime: boolean } {
  if (Math.random() < openChance) {
    return { closedAt: null, isCompletedInTime: false }
  }

  const roll = Math.random()
  if (roll < 0.65) {
    // закрыта в срок: за 1-5 дней до или в день дедлайна
    const offset = randomInt(0, 5)
    const closedAt = new Date(deadline.getTime() - offset * 86400000)
    return { closedAt, isCompletedInTime: true }
  } else if (roll < 0.85) {
    // закрыта с небольшой задержкой: 1-5 дней после
    const offset = randomInt(1, 5)
    const closedAt = new Date(deadline.getTime() + offset * 86400000)
    return { closedAt, isCompletedInTime: false }
  } else {
    // закрыта с большой задержкой: 6-15 дней после
    const offset = randomInt(6, 15)
    const closedAt = new Date(deadline.getTime() + offset * 86400000)
    return { closedAt, isCompletedInTime: false }
  }
}

async function main() {
  const periods = await prisma.reportingPeriod.findMany({ orderBy: { periodStart: 'asc' } })

  // Параметры реалистичности по периоду:
  // openChance — вероятность, что задача осталась незакрытой
  const periodConfig: Record<string, { year: number; month: number; openChance: number }> = {}
  for (const p of periods) {
    const d = new Date(p.periodStart)
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    let openChance = 0.05   // для закрытых периодов — почти все задачи закрыты
    if (!p.isClosed && p.label.includes('Май')) openChance = 0.45  // текущий месяц — половина ещё в работе
    else if (!p.isClosed) openChance = 0.20  // открытый прошлый месяц
    periodConfig[p.id] = { year, month, openChance }
  }

  console.log('Загрузка задач...')
  const tasks = await prisma.task.findMany({ select: { id: true, reportingPeriodId: true } })
  console.log(`Всего задач: ${tasks.length}`)

  // Обновляем батчами по 100
  let updated = 0
  const batchSize = 100
  for (let i = 0; i < tasks.length; i += batchSize) {
    const batch = tasks.slice(i, i + batchSize)
    await Promise.all(batch.map(task => {
      const cfg = periodConfig[task.reportingPeriodId]
      if (!cfg) return Promise.resolve()
      const deadline = randomDate(cfg.year, cfg.month)
      const { closedAt, isCompletedInTime } = generateClosure(deadline, cfg.openChance)
      return prisma.task.update({
        where: { id: task.id },
        data: { deadline, closedAt, isCompletedInTime },
      })
    }))
    updated += batch.length
    if (updated % 500 === 0) console.log(`  Обновлено: ${updated}/${tasks.length}`)
  }
  console.log(`✓ Даты задач обновлены (${tasks.length} записей)`)

  // Пересчёт метрик и оценок для всех периодов
  console.log('\nПересчёт метрик...')
  const employees = await prisma.employee.findMany({ select: { id: true } })
  for (const period of periods) {
    console.log(`  Период: ${period.label}`)
    for (const emp of employees) {
      await calculateAllMetricsForEmployee(emp.id, period.id)
    }
  }
  console.log('✓ Метрики и оценки пересчитаны')
}

main().catch(console.error).finally(() => prisma.$disconnect())
