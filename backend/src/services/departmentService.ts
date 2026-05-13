import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'

// Returns all descendant IDs including the given department itself (recursive CTE)
export async function getAllDescendantIds(departmentId: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    WITH RECURSIVE tree(id) AS (
      SELECT id FROM departments WHERE id = ${departmentId}
      UNION ALL
      SELECT d.id FROM departments d
      INNER JOIN tree t ON d.parent_id = t.id
    )
    SELECT id FROM tree
  `
  return rows.map((r) => r.id)
}

// Returns all department IDs (for virtual root "Company")
export async function getAllDepartmentIds(): Promise<string[]> {
  const rows = await prisma.department.findMany({ select: { id: true } })
  return rows.map((r) => r.id)
}

// Returns ancestor chain from root to the given node (breadcrumbs path)
export async function getAncestorPath(departmentId: string): Promise<Array<{ id: string; name: string }>> {
  const rows = await prisma.$queryRaw<{ id: string; name: string; parent_id: string | null; level: number }[]>`
    WITH RECURSIVE ancestors(id, name, parent_id, level) AS (
      SELECT id, name, parent_id, level FROM departments WHERE id = ${departmentId}
      UNION ALL
      SELECT d.id, d.name, d.parent_id, d.level FROM departments d
      INNER JOIN ancestors a ON d.id = a.parent_id
    )
    SELECT id, name, parent_id, level FROM ancestors ORDER BY level ASC
  `
  return rows.map((r) => ({ id: r.id, name: r.name }))
}

// Check if targetId is a descendant of sourceId (cycle detection)
export async function isDescendant(sourceId: string, targetId: string): Promise<boolean> {
  const descendants = await getAllDescendantIds(sourceId)
  return descendants.includes(targetId)
}

// Recalculate level for a department and all its descendants
export async function recalculateLevels(departmentId: string): Promise<void> {
  const dept = await prisma.department.findUnique({ where: { id: departmentId } })
  if (!dept) return

  let newLevel = 0
  if (dept.parentId) {
    const parent = await prisma.department.findUnique({ where: { id: dept.parentId } })
    newLevel = (parent?.level ?? 0) + 1
  }

  await prisma.department.update({ where: { id: departmentId }, data: { level: newLevel } })

  const children = await prisma.department.findMany({ where: { parentId: departmentId } })
  for (const child of children) {
    await recalculateLevels(child.id)
  }
}

// Aggregate metrics for a set of department IDs and a period
export async function aggregateForDepts(
  deptIds: string[],
  periodId: string
): Promise<{
  totalScore: number | null
  totalEmployees: number
  reliableEmployees: number
  metrics: { estimate_accuracy: number | null; rework_ratio: number | null; deadline_hit_ratio: number | null }
}> {
  if (deptIds.length === 0) {
    return { totalScore: null, totalEmployees: 0, reliableEmployees: 0, metrics: { estimate_accuracy: null, rework_ratio: null, deadline_hit_ratio: null } }
  }

  const [scores, metricValues] = await Promise.all([
    prisma.employeePerformanceScore.findMany({
      where: { departmentIdAtCalculation: { in: deptIds }, reportingPeriodId: periodId },
    }),
    prisma.employeeMetricValue.findMany({
      where: { reportingPeriodId: periodId, employee: { departmentId: { in: deptIds } }, isReliable: true },
      include: { metricDefinition: true },
    }),
  ])

  const totalEmployees = scores.length
  const reliableScores = scores.filter((s) => s.isReliable && s.totalScore != null)
  const reliableEmployees = reliableScores.length

  const avg = (vals: number[]) => vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null

  const totalScore = avg(reliableScores.map((s) => s.totalScore as number))

  const metricMap: Record<string, number[]> = {}
  for (const mv of metricValues) {
    if (mv.normalizedValue == null) continue
    const code = mv.metricDefinition.code
    if (!metricMap[code]) metricMap[code] = []
    metricMap[code].push(mv.normalizedValue)
  }

  return {
    totalScore,
    totalEmployees,
    reliableEmployees,
    metrics: {
      estimate_accuracy: avg(metricMap['estimate_accuracy'] ?? []),
      rework_ratio: avg(metricMap['rework_ratio'] ?? []),
      deadline_hit_ratio: avg(metricMap['deadline_hit_ratio'] ?? []),
    },
  }
}

export async function createDepartment(name: string, parentId: string | null) {
  let level = 0
  if (parentId) {
    const parent = await prisma.department.findUnique({ where: { id: parentId } })
    if (!parent) throw new Error('Parent department not found')
    level = parent.level + 1
  }

  return prisma.department.create({
    data: { id: uuidv4(), name, parentId, level },
  })
}
