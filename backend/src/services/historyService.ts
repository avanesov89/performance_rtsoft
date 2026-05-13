import prisma from '../lib/prisma'
import { getAllDescendantIds, getAllDepartmentIds } from './departmentService'

async function getNPeriodsEndingAt(endPeriodId: string | undefined, count: number) {
  const allPeriods = await prisma.reportingPeriod.findMany({
    orderBy: { periodStart: 'desc' },
  })

  let endIdx = endPeriodId
    ? allPeriods.findIndex((p) => p.id === endPeriodId)
    : 0

  if (endIdx === -1) endIdx = 0

  return allPeriods.slice(endIdx, endIdx + count).reverse()
}

export async function getPreviousPeriod(periodId: string) {
  const current = await prisma.reportingPeriod.findUnique({ where: { id: periodId } })
  if (!current) return null

  return prisma.reportingPeriod.findFirst({
    where: { periodStart: { lt: current.periodStart } },
    orderBy: { periodStart: 'desc' },
  })
}

export async function getEmployeeHistory(
  employeeId: string,
  endPeriodId: string | undefined,
  periodCount: number
) {
  const periods = await getNPeriodsEndingAt(endPeriodId, periodCount)
  if (periods.length === 0) return { employeeId, periods: [] }

  const periodIds = periods.map((p) => p.id)

  const [scores, metrics] = await Promise.all([
    prisma.employeePerformanceScore.findMany({
      where: { employeeId, reportingPeriodId: { in: periodIds } },
    }),
    prisma.employeeMetricValue.findMany({
      where: { employeeId, reportingPeriodId: { in: periodIds } },
      include: { metricDefinition: true },
    }),
  ])

  const scoreMap = new Map(scores.map((s) => [s.reportingPeriodId, s]))
  const metricMap = new Map<string, typeof metrics>()
  for (const m of metrics) {
    if (!metricMap.has(m.reportingPeriodId)) metricMap.set(m.reportingPeriodId, [])
    metricMap.get(m.reportingPeriodId)!.push(m)
  }

  return {
    employeeId,
    periods: periods.map((p) => {
      const score = scoreMap.get(p.id)
      const ms = metricMap.get(p.id) ?? []
      const metricsObj: Record<string, number | null> = {
        estimate_accuracy: null,
        rework_ratio: null,
        deadline_hit_ratio: null,
      }
      for (const m of ms) {
        metricsObj[m.metricDefinition.code] = m.isReliable ? m.normalizedValue : null
      }
      return {
        periodId: p.id,
        periodLabel: p.label,
        totalScore: score?.isReliable && score.totalScore != null ? score.totalScore : null,
        metrics: metricsObj,
      }
    }),
  }
}

export async function getDepartmentHistory(
  departmentId: string,
  endPeriodId: string | undefined,
  periodCount: number
) {
  const periods = await getNPeriodsEndingAt(endPeriodId, periodCount)
  if (periods.length === 0) return { departmentId, departmentName: '', periods: [] }

  const periodIds = periods.map((p) => p.id)

  // Resolve all descendant department IDs for recursive aggregation
  const isRoot = departmentId === 'root'
  const deptIds = isRoot
    ? await getAllDepartmentIds()
    : await getAllDescendantIds(departmentId)

  const [dept, scores, metricValues] = await Promise.all([
    isRoot ? Promise.resolve(null) : prisma.department.findUnique({ where: { id: departmentId } }),
    prisma.employeePerformanceScore.findMany({
      where: {
        departmentIdAtCalculation: { in: deptIds },
        reportingPeriodId: { in: periodIds },
        isReliable: true,
      },
    }),
    prisma.employeeMetricValue.findMany({
      where: {
        reportingPeriodId: { in: periodIds },
        isReliable: true,
        employee: { departmentId: { in: deptIds } },
      },
      include: { metricDefinition: true },
    }),
  ])

  const byPeriod = new Map<string, number[]>()
  for (const s of scores) {
    if (s.totalScore == null) continue
    if (!byPeriod.has(s.reportingPeriodId)) byPeriod.set(s.reportingPeriodId, [])
    byPeriod.get(s.reportingPeriodId)!.push(s.totalScore)
  }

  // metric averages: { periodId -> { code -> number[] } }
  const metricByPeriod = new Map<string, Map<string, number[]>>()
  for (const mv of metricValues) {
    if (mv.normalizedValue == null) continue
    if (!metricByPeriod.has(mv.reportingPeriodId)) metricByPeriod.set(mv.reportingPeriodId, new Map())
    const m = metricByPeriod.get(mv.reportingPeriodId)!
    if (!m.has(mv.metricDefinition.code)) m.set(mv.metricDefinition.code, [])
    m.get(mv.metricDefinition.code)!.push(mv.normalizedValue)
  }

  const avg = (vals: number[]) => vals.length > 0
    ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
    : null

  return {
    departmentId,
    departmentName: isRoot ? 'Компания' : (dept?.name ?? ''),
    periods: periods.map((p) => {
      const scoreVals = byPeriod.get(p.id) ?? []
      const mMap = metricByPeriod.get(p.id) ?? new Map<string, number[]>()
      return {
        periodId: p.id,
        periodLabel: p.label,
        averageScore: avg(scoreVals),
        metrics: {
          estimate_accuracy: avg(mMap.get('estimate_accuracy') ?? []),
          rework_ratio: avg(mMap.get('rework_ratio') ?? []),
          deadline_hit_ratio: avg(mMap.get('deadline_hit_ratio') ?? []),
        },
      }
    }),
  }
}

export async function getEmployeeTrend(
  employeeId: string,
  currentPeriodId: string,
  prevPeriodId: string
) {
  const [curScore, prevScore, curMetrics, prevMetrics] = await Promise.all([
    prisma.employeePerformanceScore.findFirst({ where: { employeeId, reportingPeriodId: currentPeriodId } }),
    prisma.employeePerformanceScore.findFirst({ where: { employeeId, reportingPeriodId: prevPeriodId } }),
    prisma.employeeMetricValue.findMany({
      where: { employeeId, reportingPeriodId: currentPeriodId },
      include: { metricDefinition: true },
    }),
    prisma.employeeMetricValue.findMany({
      where: { employeeId, reportingPeriodId: prevPeriodId },
      include: { metricDefinition: true },
    }),
  ])

  const curTotal = curScore?.isReliable ? curScore.totalScore : null
  const prevTotal = prevScore?.isReliable ? prevScore.totalScore : null

  const toMap = (ms: typeof curMetrics) => {
    const m: Record<string, number | null> = {}
    for (const v of ms) m[v.metricDefinition.code] = v.isReliable ? v.normalizedValue : null
    return m
  }

  const cur = toMap(curMetrics)
  const prev = toMap(prevMetrics)

  const delta = (c: number | null | undefined, p: number | null | undefined): number | null => {
    if (c == null || p == null) return null
    return Math.round(c) - Math.round(p)
  }

  return {
    totalScore: delta(curTotal, prevTotal),
    metrics: {
      estimate_accuracy: delta(cur.estimate_accuracy, prev.estimate_accuracy),
      rework_ratio: delta(cur.rework_ratio, prev.rework_ratio),
      deadline_hit_ratio: delta(cur.deadline_hit_ratio, prev.deadline_hit_ratio),
    },
  }
}
