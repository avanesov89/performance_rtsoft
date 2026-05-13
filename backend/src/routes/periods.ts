import { Router } from 'express'
import { getOrCreateCurrentPeriod, getAllPeriods, closePeriod } from '../services/periodService'

const router = Router()

router.get('/current', async (_req, res) => {
  try {
    const period = await getOrCreateCurrentPeriod()
    const now = new Date()
    res.json({
      id: period.id,
      label: period.label,
      periodStart: period.periodStart.toISOString().split('T')[0],
      periodEnd: period.periodEnd.toISOString().split('T')[0],
      isClosed: period.isClosed,
      isCurrent: period.periodStart <= now && now <= period.periodEnd,
    })
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/', async (_req, res) => {
  try {
    const periods = await getAllPeriods()
    res.json(periods)
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/:id/close', async (req, res) => {
  try {
    const period = await closePeriod(req.params.id)
    const now = new Date()
    res.json({
      id: period.id,
      label: period.label,
      periodStart: period.periodStart.toISOString().split('T')[0],
      periodEnd: period.periodEnd.toISOString().split('T')[0],
      isClosed: period.isClosed,
      isCurrent: period.periodStart <= now && now <= period.periodEnd,
    })
  } catch (e: any) {
    const status = e?.status
    if (status === 404) return res.status(404).json({ error: e.message })
    if (status === 400) return res.status(400).json({ error: e.message })
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
