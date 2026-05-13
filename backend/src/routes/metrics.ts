import { Router } from 'express'
import { recalculateAll } from '../services/metricsService'
import { getOrCreateCurrentPeriod } from '../services/periodService'
import prisma from '../lib/prisma'

const router = Router()

router.post('/recalculate', async (req, res) => {
  try {
    let periodId = req.query.periodId as string | undefined

    if (!periodId) {
      const period = await getOrCreateCurrentPeriod()
      periodId = period.id
    }

    const period = await prisma.reportingPeriod.findUnique({ where: { id: periodId } })
    if (!period) return res.status(404).json({ error: 'Период не найден' })
    if (period.isClosed) return res.status(400).json({ error: 'Нельзя пересчитывать закрытый период' })

    const count = await recalculateAll(periodId)
    res.json({ recalculated: count })
  } catch { res.status(500).json({ error: 'Internal server error' }) }
})

export default router
