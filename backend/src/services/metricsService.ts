import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'
import {
  normalizeDeadlineHitRatio,
  normalizeEstimateAccuracy,
  normalizeReworkRatio,
} from '../lib/metrics'

export { getOrCreateCurrentPeriod as getCurrentPeriod } from './periodService'

async function getMetricDefinitions() {
  return prisma.metricDefinition.findMany({ where: { isActive: true } })
}

async function calcDeadlineHitRatio(
  employeeId: string,
  reportingPeriodId: string,
  metricDefId: string
) {
  const tasks = await prisma.task.findMany({
    where: { employeeId, reportingPeriodId, closedAt: { not: null } },
  })
  const total = tasks.length
  const passed = tasks.filter((t) => t.isCompletedInTime).length

  await prisma.employeeMetricValue.upsert({
    where: { employeeId_reportingPeriodId_metricDefinitionId: { employeeId, reportingPeriodId, metricDefinitionId: metricDefId } },
    update: {
      rawValue: total === 0 ? null : passed / total,
      normalizedValue: total === 0 ? null : normalizeDeadlineHitRatio(passed / total),
      dataPointsCount: total,
      dataPointsPassed: passed,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
    create: {
      id: uuidv4(),
      employeeId,
      reportingPeriodId,
      metricDefinitionId: metricDefId,
      rawValue: total === 0 ? null : passed / total,
      normalizedValue: total === 0 ? null : normalizeDeadlineHitRatio(passed / total),
      dataPointsCount: total,
      dataPointsPassed: passed,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
  })
}

async function calcEstimateAccuracy(
  employeeId: string,
  reportingPeriodId: string,
  metricDefId: string
) {
  const tasks = await prisma.task.findMany({
    where: {
      employeeId,
      reportingPeriodId,
      closedAt: { not: null },
      estimateHours: { not: null, gt: 0 },
      actualHours: { not: null, gt: 0 },
    },
  })
  const total = tasks.length
  const rawValue =
    total >= 3
      ? tasks.reduce((s, t) => s + t.actualHours! / t.estimateHours!, 0) / total
      : null

  await prisma.employeeMetricValue.upsert({
    where: { employeeId_reportingPeriodId_metricDefinitionId: { employeeId, reportingPeriodId, metricDefinitionId: metricDefId } },
    update: {
      rawValue,
      normalizedValue: rawValue != null ? normalizeEstimateAccuracy(rawValue) : null,
      dataPointsCount: total,
      dataPointsPassed: null,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
    create: {
      id: uuidv4(),
      employeeId,
      reportingPeriodId,
      metricDefinitionId: metricDefId,
      rawValue,
      normalizedValue: rawValue != null ? normalizeEstimateAccuracy(rawValue) : null,
      dataPointsCount: total,
      dataPointsPassed: null,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
  })
}

async function calcReworkRatio(
  employeeId: string,
  reportingPeriodId: string,
  metricDefId: string
) {
  const tasks = await prisma.task.findMany({
    where: { employeeId, reportingPeriodId, closedAt: { not: null } },
  })
  const total = tasks.length
  const rawValue =
    total >= 3
      ? tasks.reduce((s, t) => s + t.returnsCount, 0) / total
      : null

  await prisma.employeeMetricValue.upsert({
    where: { employeeId_reportingPeriodId_metricDefinitionId: { employeeId, reportingPeriodId, metricDefinitionId: metricDefId } },
    update: {
      rawValue,
      normalizedValue: rawValue != null ? normalizeReworkRatio(rawValue) : null,
      dataPointsCount: total,
      dataPointsPassed: null,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
    create: {
      id: uuidv4(),
      employeeId,
      reportingPeriodId,
      metricDefinitionId: metricDefId,
      rawValue,
      normalizedValue: rawValue != null ? normalizeReworkRatio(rawValue) : null,
      dataPointsCount: total,
      dataPointsPassed: null,
      isReliable: total >= 3,
      calculatedAt: new Date(),
    },
  })
}

async function findProfileDepartmentId(startDeptId: string): Promise<string | null> {
  let cursor: string | null = startDeptId
  while (cursor !== null) {
    const deptId: string = cursor
    const count = await prisma.departmentMetricProfile.count({ where: { departmentId: deptId } })
    if (count > 0) return deptId
    const row = await prisma.$queryRaw<Array<{ parent_id: string | null }>>`SELECT parent_id FROM departments WHERE id = ${deptId}`
    cursor = row[0]?.parent_id ?? null
  }
  return null
}

async function calcPerformanceScore(
  employeeId: string,
  reportingPeriodId: string,
  departmentId: string
) {
  // Find nearest ancestor (including self) that has metric profiles
  const profileDeptId = await findProfileDepartmentId(departmentId)
  const profiles = profileDeptId ? await prisma.departmentMetricProfile.findMany({
    where: { departmentId: profileDeptId },
    include: { metricDefinition: true },
  }) : []
  const metricValues = await prisma.employeeMetricValue.findMany({
    where: { employeeId, reportingPeriodId },
  })
  const valueByDefId = new Map(metricValues.map((v) => [v.metricDefinitionId, v]))

  const total = profiles.length
  let weightedSum = 0
  let effectiveWeight = 0
  let filled = 0

  for (const profile of profiles) {
    const val = valueByDefId.get(profile.metricDefinitionId)
    if (val && val.isReliable && val.normalizedValue != null) {
      weightedSum += val.normalizedValue * profile.weight
      effectiveWeight += profile.weight
      filled++
    }
  }

  const totalScore = effectiveWeight > 0 ? weightedSum / effectiveWeight : null
  const coverageRatio = total > 0 ? (filled / total) * 100 : 0
  const isReliable = coverageRatio >= 60

  await prisma.employeePerformanceScore.upsert({
    where: { employeeId_reportingPeriodId: { employeeId, reportingPeriodId } },
    update: {
      departmentIdAtCalculation: departmentId,
      totalScore,
      metricsCountTotal: total,
      metricsCountFilled: filled,
      coverageRatio,
      isReliable,
      calculatedAt: new Date(),
    },
    create: {
      id: uuidv4(),
      employeeId,
      reportingPeriodId,
      departmentIdAtCalculation: departmentId,
      totalScore,
      metricsCountTotal: total,
      metricsCountFilled: filled,
      coverageRatio,
      isReliable,
      calculatedAt: new Date(),
    },
  })
}

export async function calculateAllMetricsForEmployee(
  employeeId: string,
  reportingPeriodId: string
) {
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } })
  if (!employee) return

  const defs = await getMetricDefinitions()
  const defMap = new Map(defs.map((d) => [d.code, d]))

  const dlDef = defMap.get('deadline_hit_ratio')
  const eaDef = defMap.get('estimate_accuracy')
  const rrDef = defMap.get('rework_ratio')

  if (dlDef) await calcDeadlineHitRatio(employeeId, reportingPeriodId, dlDef.id)
  if (eaDef) await calcEstimateAccuracy(employeeId, reportingPeriodId, eaDef.id)
  if (rrDef) await calcReworkRatio(employeeId, reportingPeriodId, rrDef.id)

  await calcPerformanceScore(employeeId, reportingPeriodId, employee.departmentId)
}

export async function recalculateAll(reportingPeriodId: string): Promise<number> {
  const employees = await prisma.employee.findMany({ where: { status: 'active' } })
  await Promise.all(
    employees.map((e) => calculateAllMetricsForEmployee(e.id, reportingPeriodId))
  )
  return employees.length
}
