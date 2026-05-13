import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { DeptHistoryPeriodPoint } from '../api'

const ACCENT = '#4F46E5'
const TEXT_MUTED = '#718096'

interface Props {
  periods: DeptHistoryPeriodPoint[]
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const val = payload[0]?.value
  return (
    <div className="bg-surface border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <div className="font-medium text-text-primary mb-1">{label}</div>
      <div className="text-accent font-mono font-semibold">
        {val != null ? Math.round(val) : '—'}
      </div>
    </div>
  )
}

export default function DepartmentChart({ periods }: Props) {
  const hasEnough = periods.filter(p => p.averageScore != null).length >= 2
  if (!hasEnough) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-6">
        <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1">Динамика эффективности отдела</div>
        <p className="text-xs text-text-muted/60 mt-4 text-center py-4">Недостаточно данных для графика</p>
      </div>
    )
  }

  const data = periods.map(p => ({
    name: p.periodLabel.replace(' 2025', '').replace(' 2026', ''),
    score: p.averageScore,
  }))

  return (
    <div className="bg-surface border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">Динамика эффективности отдела</span>
        <span className="text-xs text-text-muted/50">Последние 6 месяцев</span>
      </div>
      <ResponsiveContainer width="100%" height={130}>
        <LineChart data={data} margin={{ top: 16, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: TEXT_MUTED }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: TEXT_MUTED }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="score"
            stroke={ACCENT}
            strokeWidth={2.5}
            dot={{ r: 4, fill: ACCENT, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
