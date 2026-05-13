import { Router } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'
import { calculateAllMetricsForEmployee } from '../services/metricsService'
import { getOrCreateCurrentPeriod } from '../services/periodService'
import { getPreviousPeriod, getEmployeeHistory, getEmployeeTrend } from '../services/historyService'

const router = Router()

const createEmployeeSchema = z.object({
  fullName: z.string().min(1),
  position: z.string().optional(),
  departmentId: z.string().min(1),
})

const updateEmployeeSchema = z.object({
  fullName: z.string().min(1).optional(),
  position: z.string().optional(),
  departmentId: z.string().min(1).optional(),
})

function formatMetrics(values: Array<{ metricDefinitionId: string; rawValue: number | null; normalizedValue: number | null; dataPointsCount: number | null; dataPointsPassed: number | null; isReliable: boolean; metricDefinition: { code: string } }>) {
  const result: Record<string, object> = {}
  for (const v of values) {
    result[v.metricDefinition.code] = {
      rawValue: v.rawValue,
      normalizedValue: v.normalizedValue,
      dataPointsCount: v.dataPointsCount ?? 0,
      dataPointsPassed: v.dataPointsPassed,
      isReliable: v.isReliable,
    }
  }
  return result
}

function formatScore(score: { totalScore: number | null; metricsCountTotal: number; metricsCountFilled: number; coverageRatio: number; isReliable: boolean } | null) {
  if (!score) return null
  return {
    totalScore: score.totalScore,
    metricsCountTotal: score.metricsCountTotal,
    metricsCountFilled: score.metricsCountFilled,
    coverageRatio: score.coverageRatio,
    isReliable: score.isReliable,
  }
}

async function resolvePeriodId(queryPeriodId?: string): Promise<string> {
  if (queryPeriodId) return queryPeriodId
  const period = await getOrCreateCurrentPeriod()
  return period.id
}

router.get('/', async (req, res) => {
  try {
    const periodId = await resolvePeriodId(req.query.periodId as string | undefined)
    const prevPeriod = await getPreviousPeriod(periodId)

    const employees = await prisma.employee.findMany({
      where: { status: 'active' },
      include: {
        metricValues: {
          where: { reportingPeriodId: periodId },
          include: { metricDefinition: true },
        },
        performanceScores: {
          where: { reportingPeriodId: periodId },
        },
      },
      orderBy: { fullName: 'asc' },
    })

    // Bulk fetch previous period data for trends
    let prevScores: Map<string, any> = new Map()
    let prevMetrics: Map<string, any[]> = new Map()
    if (prevPeriod) {
      const [ps, pm] = await Promise.all([
        prisma.employeePerformanceScore.findMany({
          where: { reportingPeriodId: prevPeriod.id, employeeId: { in: employees.map(e => e.id) } },
        }),
        prisma.employeeMetricValue.findMany({
          where: { reportingPeriodId: prevPeriod.id, employeeId: { in: employees.map(e => e.id) } },
          include: { metricDefinition: true },
        }),
      ])
      prevScores = new Map(ps.map(s => [s.employeeId, s]))
      for (const m of pm) {
        if (!prevMetrics.has(m.employeeId)) prevMetrics.set(m.employeeId, [])
        prevMetrics.get(m.employeeId)!.push(m)
      }
    }

    const delta = (c: number | null | undefined, p: number | null | undefined) =>
      c != null && p != null ? Math.round(c) - Math.round(p) : null

    res.json(
      employees.map((e) => {
        const curScore = (e.performanceScores ?? [])[0] ?? null
        const prevS = prevScores.get(e.id)
        const prevMs = prevMetrics.get(e.id) ?? []
        const curMetrics = (e.metricValues ?? []) as any[]

        const curM = (code: string) => curMetrics.find((m: any) => m.metricDefinition.code === code)
        const prevM = (code: string) => prevMs.find((m: any) => m.metricDefinition.code === code)

        const trend = prevPeriod ? {
          totalScore: delta(
            curScore?.isReliable ? curScore.totalScore : null,
            prevS?.isReliable ? prevS.totalScore : null
          ),
          metrics: {
            estimate_accuracy: delta(
              curM('estimate_accuracy')?.isReliable ? curM('estimate_accuracy')?.normalizedValue : null,
              prevM('estimate_accuracy')?.isReliable ? prevM('estimate_accuracy')?.normalizedValue : null
            ),
            rework_ratio: delta(
              curM('rework_ratio')?.isReliable ? curM('rework_ratio')?.normalizedValue : null,
              prevM('rework_ratio')?.isReliable ? prevM('rework_ratio')?.normalizedValue : null
            ),
            deadline_hit_ratio: delta(
              curM('deadline_hit_ratio')?.isReliable ? curM('deadline_hit_ratio')?.normalizedValue : null,
              prevM('deadline_hit_ratio')?.isReliable ? prevM('deadline_hit_ratio')?.normalizedValue : null
            ),
          },
        } : null

        return {
          id: e.id,
          fullName: e.fullName,
          position: e.position,
          departmentId: e.departmentId,
          periodId,
          metrics: formatMetrics(curMetrics),
          score: formatScore(curScore),
          trend,
        }
      })
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id/history', async (req, res) => {
  try {
    const { id } = req.params
    const endPeriodId = req.query.endPeriodId as string | undefined
    const periodCount = parseInt(req.query.periods as string) || 6

    const employee = await prisma.employee.findUnique({ where: { id } })
    if (!employee) return res.status(404).json({ error: 'Employee not found' })

    const history = await getEmployeeHistory(id, endPeriodId, periodCount)
    res.json(history)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const periodId = await resolvePeriodId(req.query.periodId as string | undefined)
    const prevPeriod = await getPreviousPeriod(periodId)

    const employee = await prisma.employee.findUnique({
      where: { id: req.params.id },
      include: {
        metricValues: {
          where: { reportingPeriodId: periodId },
          include: { metricDefinition: true },
        },
        performanceScores: {
          where: { reportingPeriodId: periodId },
        },
        tasks: {
          where: { reportingPeriodId: periodId },
          orderBy: { deadline: 'asc' },
        },
      },
    })

    if (!employee) return res.status(404).json({ error: 'Employee not found' })

    const trend = prevPeriod
      ? await getEmployeeTrend(employee.id, periodId, prevPeriod.id)
      : null

    res.json({
      id: employee.id,
      fullName: employee.fullName,
      position: employee.position,
      departmentId: employee.departmentId,
      periodId,
      metrics: formatMetrics((employee.metricValues ?? []) as any),
      score: formatScore((employee.performanceScores ?? [])[0] ?? null),
      trend,
      tasks: (employee.tasks ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline.toISOString().split('T')[0],
        closedAt: t.closedAt ? t.closedAt.toISOString().split('T')[0] : null,
        isCompletedInTime: t.isCompletedInTime,
        estimateHours: t.estimateHours,
        actualHours: t.actualHours,
        returnsCount: t.returnsCount,
      })),
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', async (req, res) => {
  try {
    const data = createEmployeeSchema.parse(req.body)
    const period = await getOrCreateCurrentPeriod()
    const employee = await prisma.employee.create({
      data: { id: uuidv4(), ...data },
    })
    if (period) await calculateAllMetricsForEmployee(employee.id, period.id)
    res.status(201).json(employee)
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const data = updateEmployeeSchema.parse(req.body)
    const employee = await prisma.employee.update({ where: { id: req.params.id }, data })
    res.json(employee)
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await prisma.employee.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
