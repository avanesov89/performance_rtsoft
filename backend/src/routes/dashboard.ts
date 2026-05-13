import { Router } from 'express'
import prisma from '../lib/prisma'
import { getOrCreateCurrentPeriod } from '../services/periodService'
import { getPreviousPeriod } from '../services/historyService'
import {
  getAllDescendantIds,
  getAllDepartmentIds,
  getAncestorPath,
  aggregateForDepts,
} from '../services/departmentService'

const router = Router()

async function resolvePeriodId(queryPeriodId?: string): Promise<string> {
  if (queryPeriodId) return queryPeriodId
  const period = await getOrCreateCurrentPeriod()
  return period.id
}

router.get('/', async (req, res) => {
  try {
    const nodeId = req.query.nodeId as string | undefined
    const periodId = await resolvePeriodId(req.query.periodId as string | undefined)
    const prevPeriod = await getPreviousPeriod(periodId)

    const isRoot = !nodeId

    // Resolve descendant IDs for the current context
    const deptIds = isRoot
      ? await getAllDepartmentIds()
      : await getAllDescendantIds(nodeId!)

    // Build breadcrumbs
    const breadcrumbs: Array<{ id: string | null; name: string }> = [{ id: null, name: 'Компания' }]
    if (!isRoot) {
      const path = await getAncestorPath(nodeId!)
      for (const node of path) {
        breadcrumbs.push({ id: node.id, name: node.name })
      }
    }

    // Current node info
    let contextName = 'Компания'
    if (!isRoot) {
      const dept = await prisma.department.findUnique({ where: { id: nodeId } })
      contextName = dept?.name ?? 'Неизвестный отдел'
    }

    // Aggregate summary for current period
    const summary = await aggregateForDepts(deptIds, periodId)

    // Trend: compare with previous period
    let trend: { totalScore: number | null; metrics: { estimate_accuracy: number | null; rework_ratio: number | null; deadline_hit_ratio: number | null } } | null = null
    if (prevPeriod) {
      const prevSummary = await aggregateForDepts(deptIds, prevPeriod.id)
      const d = (c: number | null, p: number | null) => c != null && p != null ? c - p : null
      trend = {
        totalScore: d(summary.totalScore, prevSummary.totalScore),
        metrics: {
          estimate_accuracy: d(summary.metrics.estimate_accuracy, prevSummary.metrics.estimate_accuracy),
          rework_ratio: d(summary.metrics.rework_ratio, prevSummary.metrics.rework_ratio),
          deadline_hit_ratio: d(summary.metrics.deadline_hit_ratio, prevSummary.metrics.deadline_hit_ratio),
        },
      }
    }

    // Sub-departments (direct children of the current node)
    const directChildren = await prisma.department.findMany({
      where: { parentId: isRoot ? null : nodeId },
      orderBy: { name: 'asc' },
    })

    const subDepartments = await Promise.all(
      directChildren.map(async (child) => {
        const childDeptIds = await getAllDescendantIds(child.id)
        const childSummary = await aggregateForDepts(childDeptIds, periodId)

        let childTrend: { totalScore: number | null } | null = null
        if (prevPeriod) {
          const prevChildSummary = await aggregateForDepts(childDeptIds, prevPeriod.id)
          const d = (c: number | null, p: number | null) => c != null && p != null ? c - p : null
          childTrend = { totalScore: d(childSummary.totalScore, prevChildSummary.totalScore) }
        }

        return {
          id: child.id,
          name: child.name,
          level: child.level,
          totalScore: childSummary.totalScore,
          metrics: childSummary.metrics,
          totalEmployees: childSummary.totalEmployees,
          reliableEmployees: childSummary.reliableEmployees,
          trend: childTrend,
        }
      })
    )

    // Sort subdepts by totalScore descending
    subDepartments.sort((a, b) => {
      if (a.totalScore == null && b.totalScore == null) return 0
      if (a.totalScore == null) return 1
      if (b.totalScore == null) return -1
      return b.totalScore - a.totalScore
    })

    // Direct employees of this node (not recursive)
    const directEmployeeWhere = isRoot
      ? { status: 'active' as const, department: { parentId: null } }  // won't show in root
      : { status: 'active' as const, departmentId: nodeId }

    const directEmps = isRoot ? [] : await prisma.employee.findMany({
      where: directEmployeeWhere,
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

    // Bulk prev period data for employee trends
    let prevEmpScores = new Map<string, any>()
    let prevEmpMetrics = new Map<string, any[]>()
    if (prevPeriod && directEmps.length > 0) {
      const empIds = directEmps.map((e) => e.id)
      const [ps, pm] = await Promise.all([
        prisma.employeePerformanceScore.findMany({
          where: { reportingPeriodId: prevPeriod.id, employeeId: { in: empIds } },
        }),
        prisma.employeeMetricValue.findMany({
          where: { reportingPeriodId: prevPeriod.id, employeeId: { in: empIds } },
          include: { metricDefinition: true },
        }),
      ])
      prevEmpScores = new Map(ps.map((s) => [s.employeeId, s]))
      for (const m of pm) {
        if (!prevEmpMetrics.has(m.employeeId)) prevEmpMetrics.set(m.employeeId, [])
        prevEmpMetrics.get(m.employeeId)!.push(m)
      }
    }

    const delta = (c: number | null | undefined, p: number | null | undefined) =>
      c != null && p != null ? Math.round(c) - Math.round(p) : null

    const directEmployees = directEmps.map((e) => {
      const curScore = (e.performanceScores ?? [])[0] ?? null
      const prevS = prevEmpScores.get(e.id)
      const prevMs = prevEmpMetrics.get(e.id) ?? []
      const curMetrics = (e.metricValues ?? []) as any[]

      const curM = (code: string) => curMetrics.find((m: any) => m.metricDefinition.code === code)
      const prevM = (code: string) => prevMs.find((m: any) => m.metricDefinition.code === code)

      const empTrend = prevPeriod ? {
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

      const metricsFormatted: Record<string, object> = {}
      for (const v of curMetrics as any[]) {
        metricsFormatted[v.metricDefinition.code] = {
          rawValue: v.rawValue,
          normalizedValue: v.normalizedValue,
          dataPointsCount: v.dataPointsCount ?? 0,
          dataPointsPassed: v.dataPointsPassed,
          isReliable: v.isReliable,
        }
      }

      return {
        id: e.id,
        fullName: e.fullName,
        position: e.position,
        departmentId: e.departmentId,
        totalScore: curScore?.isReliable ? curScore.totalScore : null,
        coverageRatio: curScore?.coverageRatio ?? null,
        metrics: metricsFormatted,
        trend: empTrend,
      }
    })

    res.json({
      context: {
        nodeId: isRoot ? null : nodeId,
        name: contextName,
        breadcrumbs,
      },
      summary: {
        ...summary,
        trend,
      },
      subDepartments,
      directEmployees,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
