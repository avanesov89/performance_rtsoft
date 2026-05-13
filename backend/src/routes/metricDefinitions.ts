import { Router } from 'express'
import prisma from '../lib/prisma'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const dept = await prisma.department.findFirst()
    if (!dept) return res.json([])

    const profiles = await prisma.departmentMetricProfile.findMany({
      where: { departmentId: dept.id },
      include: { metricDefinition: true },
      orderBy: { sortOrder: 'asc' },
    })

    res.json(
      profiles.map((p) => ({
        id: p.metricDefinition.id,
        code: p.metricDefinition.code,
        name: p.metricDefinition.name,
        description: p.metricDefinition.description,
        weight: p.weight,
        sortOrder: p.sortOrder,
      }))
    )
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
