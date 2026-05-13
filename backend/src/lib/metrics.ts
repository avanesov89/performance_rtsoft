export function normalizeDeadlineHitRatio(rawValue: number): number {
  const p = rawValue * 100
  if (p === 100) return 100
  if (p >= 90) return 90
  if (p >= 80) return 75
  if (p >= 70) return 60
  if (p >= 60) return 45
  if (p >= 50) return 30
  if (p >= 30) return 15
  return 0
}

export function normalizeEstimateAccuracy(deviation: number): number {
  if (deviation >= 0.85 && deviation <= 1.15) return 100
  if (deviation >= 1.15 && deviation < 1.30) return 85
  if (deviation > 0.70 && deviation < 0.85) return 90
  if (deviation >= 1.30 && deviation < 1.50) return 65
  if (deviation > 0.50 && deviation <= 0.70) return 75
  if (deviation >= 1.50 && deviation < 2.00) return 40
  if (deviation > 0.30 && deviation <= 0.50) return 55
  if (deviation >= 2.00) return 15
  if (deviation <= 0.30) return 30
  return 0
}

export function normalizeReworkRatio(avgReturns: number): number {
  if (avgReturns === 0) return 100
  if (avgReturns <= 0.3) return 90
  if (avgReturns <= 0.6) return 75
  if (avgReturns <= 1.0) return 60
  if (avgReturns <= 1.5) return 45
  if (avgReturns <= 2.0) return 30
  if (avgReturns <= 3.0) return 15
  return 0
}
