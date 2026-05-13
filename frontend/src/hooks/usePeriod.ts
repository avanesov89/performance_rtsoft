import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { periodsApi, Period } from '../api'

export function usePeriod() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: periods = [], isError } = useQuery({ queryKey: ['periods'], queryFn: periodsApi.getAll })

  const activePeriodId = searchParams.get('periodId') ?? null

  const activePeriod: Period | undefined = activePeriodId
    ? periods.find(p => p.id === activePeriodId)
    : periods.find(p => p.isCurrent)

  const idx = activePeriod ? periods.findIndex(p => p.id === activePeriod.id) : -1

  const canGoPrev = idx < periods.length - 1
  const canGoNext = idx > 0

  const goToPrev = () => {
    if (!canGoPrev) return
    const prev = periods[idx + 1]
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('periodId', prev.id); return n })
  }

  const goToNext = () => {
    if (!canGoNext) return
    const next = periods[idx - 1]
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('periodId', next.id); return n })
  }

  const setPeriodId = (id: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('periodId', id); return n })

  return { periods, activePeriod, canGoPrev, canGoNext, goToPrev, goToNext, setPeriodId, isError }
}
