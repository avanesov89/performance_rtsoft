import { Router } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'
import { calculateAllMetricsForEmployee } from '../services/metricsService'
import { findOrCreatePeriodForDate, getOrCreateCurrentPeriod } from '../services/periodService'

const router = Router()

const taskSchema = z.object({
  title: z.string().min(1),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  closedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  estimateHours: z.number().positive().optional().nullable(),
  actualHours: z.number().min(0).optional().nullable(),
  returnsCount: z.number().int().min(0).optional(),
})

function computeIsInTime(deadline: Date, closedAt: Date | null) {
  if (!closedAt) return false
  return closedAt <= deadline
}

function formatTask(t: any) {
  return {
    id: t.id,
    title: t.title,
    deadline: t.deadline.toISOString().split('T')[0],
    closedAt: t.closedAt ? t.closedAt.toISOString().split('T')[0] : null,
    isCompletedInTime: t.isCompletedInTime,
    estimateHours: t.estimateHours,
    actualHours: t.actualHours,
    returnsCount: t.returnsCount,
    employee: t.employee,
  }
}

router.get('/employees/:employeeId/tasks', async (req, res) => {
  try {
    const period = await getOrCreateCurrentPeriod()
    const tasks = await prisma.task.findMany({
      where: { employeeId: req.params.employeeId, reportingPeriodId: period.id },
      orderBy: { deadline: 'asc' },
    })
    res.json(tasks.map(formatTask))
  } catch { res.status(500).json({ error: 'Internal server error' }) }
})

router.post('/employees/:employeeId/tasks', async (req, res) => {
  try {
    const data = taskSchema.parse(req.body)

    const period = await findOrCreatePeriodForDate(new Date(data.deadline))
    if (period.isClosed) {
      return res.status(403).json({ error: 'Период закрыт. Редактирование задач запрещено.' })
    }

    const deadline = new Date(data.deadline)
    const closedAt = data.closedAt ? new Date(data.closedAt) : null
    const isCompletedInTime = computeIsInTime(deadline, closedAt)

    const task = await prisma.task.create({
      data: {
        id: uuidv4(),
        employeeId: req.params.employeeId,
        reportingPeriodId: period.id,
        title: data.title,
        deadline,
        closedAt,
        isCompletedInTime,
        estimateHours: data.estimateHours ?? null,
        actualHours: data.actualHours ?? null,
        returnsCount: data.returnsCount ?? 0,
      },
    })

    await calculateAllMetricsForEmployee(req.params.employeeId, period.id)
    res.status(201).json(formatTask(task))
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    console.error(e)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/tasks', async (_req, res) => {
  try {
    const period = await getOrCreateCurrentPeriod()
    const tasks = await prisma.task.findMany({
      where: { reportingPeriodId: period.id },
      include: { employee: { select: { id: true, fullName: true } } },
      orderBy: { deadline: 'asc' },
    })
    res.json(tasks.map(formatTask))
  } catch { res.status(500).json({ error: 'Internal server error' }) }
})

router.put('/tasks/:id', async (req, res) => {
  try {
    const data = taskSchema.partial().parse(req.body)
    const existing = await prisma.task.findUnique({ where: { id: req.params.id } })
    if (!existing) return res.status(404).json({ error: 'Task not found' })

    // Проверяем текущий период задачи
    const currentPeriod = await prisma.reportingPeriod.findUnique({ where: { id: existing.reportingPeriodId } })
    if (currentPeriod?.isClosed) {
      return res.status(403).json({ error: 'Период закрыт. Редактирование задач запрещено.' })
    }

    let newReportingPeriodId = existing.reportingPeriodId

    // Если меняется deadline — вычислить новый период
    if (data.deadline) {
      const newPeriod = await findOrCreatePeriodForDate(new Date(data.deadline))
      if (newPeriod.isClosed) {
        return res.status(403).json({ error: 'Период закрыт. Редактирование задач запрещено.' })
      }
      newReportingPeriodId = newPeriod.id
    }

    const deadline = data.deadline ? new Date(data.deadline) : existing.deadline
    const closedAt =
      data.closedAt !== undefined
        ? data.closedAt ? new Date(data.closedAt) : null
        : existing.closedAt
    const isCompletedInTime = computeIsInTime(deadline, closedAt)

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(data.title && { title: data.title }),
        deadline,
        closedAt,
        isCompletedInTime,
        reportingPeriodId: newReportingPeriodId,
        ...(data.estimateHours !== undefined && { estimateHours: data.estimateHours }),
        ...(data.actualHours !== undefined && { actualHours: data.actualHours }),
        ...(data.returnsCount !== undefined && { returnsCount: data.returnsCount }),
      },
    })

    await calculateAllMetricsForEmployee(task.employeeId, task.reportingPeriodId)
    res.json(formatTask(task))
  } catch (e) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors })
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/tasks/:id', async (req, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } })
    if (!task) return res.status(404).json({ error: 'Task not found' })

    const period = await prisma.reportingPeriod.findUnique({ where: { id: task.reportingPeriodId } })
    if (period?.isClosed) {
      return res.status(403).json({ error: 'Период закрыт. Редактирование задач запрещено.' })
    }

    await prisma.task.delete({ where: { id: req.params.id } })
    await calculateAllMetricsForEmployee(task.employeeId, task.reportingPeriodId)
    res.status(204).send()
  } catch { res.status(500).json({ error: 'Internal server error' }) }
})

export default router
