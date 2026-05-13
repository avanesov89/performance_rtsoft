import { Router } from 'express'
import { z } from 'zod'
import prisma from '../lib/prisma'
import { getDepartmentHistory } from '../services/historyService'
import {
  createDepartment,
  isDescendant,
  recalculateLevels,
  getAllDescendantIds,
} from '../services/departmentService'

const router = Router()

// GET /tree — flat list of all departments with counts
router.get('/tree', async (_req, res) => {
  try {
    const departments = await prisma.department.findMany({
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
    })

    const [empCounts, childCounts] = await Promise.all([
      prisma.employee.groupBy({ by: ['departmentId'], where: { status: 'active' }, _count: true }),
      prisma.department.groupBy({ by: ['parentId'], _count: true }),
    ])

    const empMap = new Map(empCounts.map((e) => [e.departmentId, e._count]))
    const childMap = new Map(childCounts.filter((c) => c.parentId != null).map((c) => [c.parentId!, c._count]))

    res.json({
      nodes: departments.map((d) => ({
        id: d.id,
        name: d.name,
        parentId: d.parentId,
        level: d.level,
        employeesCount: empMap.get(d.id) ?? 0,
        childrenCount: childMap.get(d.id) ?? 0,
      })),
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /departments — list, optionally filtered by parentId
router.get('/', async (req, res) => {
  try {
    const parentIdFilter = req.query.parentId as string | undefined
    const where = parentIdFilter !== undefined
      ? { parentId: parentIdFilter === 'null' ? null : parentIdFilter }
      : {}

    const departments = await prisma.department.findMany({
      where,
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
    })

    const [empCounts, childCounts] = await Promise.all([
      prisma.employee.groupBy({ by: ['departmentId'], where: { status: 'active' }, _count: true }),
      prisma.department.groupBy({ by: ['parentId'], _count: true }),
    ])

    const empMap = new Map(empCounts.map((e) => [e.departmentId, e._count]))
    const childMap = new Map(childCounts.filter((c) => c.parentId != null).map((c) => [c.parentId!, c._count]))

    res.json(
      departments.map((d) => ({
        id: d.id,
        name: d.name,
        parentId: d.parentId,
        level: d.level,
        employeesCount: empMap.get(d.id) ?? 0,
        childrenCount: childMap.get(d.id) ?? 0,
      }))
    )
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /departments
const createSchema = z.object({
  name: z.string().min(1),
  parentId: z.string().nullable().optional(),
})

router.post('/', async (req, res) => {
  try {
    const { name, parentId } = createSchema.parse(req.body)
    const dept = await createDepartment(name, parentId ?? null)
    res.status(201).json({ id: dept.id, name: dept.name, parentId: dept.parentId, level: dept.level })
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    if (e instanceof Error) return res.status(400).json({ error: e.message })
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /departments/:id
const updateSchema = z.object({
  name: z.string().min(1).optional(),
  parentId: z.string().nullable().optional(),
})

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { name, parentId } = updateSchema.parse(req.body)

    const dept = await prisma.department.findUnique({ where: { id } })
    if (!dept) return res.status(404).json({ error: 'Department not found' })

    if (parentId !== undefined && parentId !== dept.parentId) {
      // Cycle detection: new parent must not be a descendant of this dept
      if (parentId !== null && (parentId === id || await isDescendant(id, parentId))) {
        return res.status(400).json({ error: 'Нельзя сделать отдел потомком его собственного потомка' })
      }
    }

    const updated = await prisma.department.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(parentId !== undefined ? { parentId } : {}),
      },
    })

    if (parentId !== undefined && parentId !== dept.parentId) {
      await recalculateLevels(id)
      const fresh = await prisma.department.findUnique({ where: { id } })
      return res.json({ id: fresh!.id, name: fresh!.name, parentId: fresh!.parentId, level: fresh!.level })
    }

    res.json({ id: updated.id, name: updated.name, parentId: updated.parentId, level: updated.level })
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    console.error(e)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /departments/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const [childCount, empCount] = await Promise.all([
      prisma.department.count({ where: { parentId: id } }),
      prisma.employee.count({ where: { departmentId: id, status: 'active' } }),
    ])

    if (childCount > 0 || empCount > 0) {
      return res.status(400).json({ error: 'Нельзя удалить отдел с сотрудниками или подотделами' })
    }

    await prisma.department.delete({ where: { id } })
    res.status(204).send()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /departments/:id/history
router.get('/:id/history', async (req, res) => {
  try {
    const { id } = req.params
    const endPeriodId = req.query.endPeriodId as string | undefined
    const periodCount = parseInt(req.query.periods as string) || 6

    // Support "root" as virtual company root
    if (id !== 'root') {
      const dept = await prisma.department.findUnique({ where: { id } })
      if (!dept) return res.status(404).json({ error: 'Department not found' })
    }

    const history = await getDepartmentHistory(id, endPeriodId, periodCount)
    res.json(history)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
