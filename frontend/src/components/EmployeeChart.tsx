import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { HistoryPeriodPoint } from '../api'

interface Props {
  periods: HistoryPeriodPoint[]
}

const LINES = [
  { key: 'totalScore',         label: 'Итог',             color: '#6366f1', width: 2.5 },
  { key: 'estimate_accuracy',  label: 'Точность оценки',  color: '#f97316', width: 1.5 },
  { key: 'rework_ratio',       label: 'Возвраты',         color: '#a855f7', width: 1.5 },
  { key: 'deadline_hit_ratio', label: 'Дедлайны',         color: '#22c55e', width: 1.5 },
]

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded-lg px-3 py-2.5 text-xs shadow-lg space-y-1 min-w-[160px]">
      <div className="font-medium text-text-primary mb-2">{label}</div>
      {LINES.map(l => {
        const item = payload.find((p: any) => p.dataKey === l.key)
        const val = item?.value
        return (
          <div key={l.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: l.color }} />
              <span className="text-text-muted">{l.label}</span>
            </span>
            <span className="font-mono font-semibold" style={{ color: l.color }}>
              {val != null ? Math.round(val) : '—'}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function CustomLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 justify-end mb-1">
      {LINES.map(l => (
        <span key={l.key} className="flex items-center gap-1.5 text-xs text-text-muted">
          <span className="w-5 rounded" style={{ height: l.width + 1, background: l.color, display: 'inline-block' }} />
          {l.label}
        </span>
      ))}
    </div>
  )
}

export default function EmployeeChart({ periods }: Props) {
  const hasEnough = periods.filter(p => p.totalScore != null).length >= 2
  if (!hasEnough) return null

  const data = periods.map(p => ({
    name: p.periodLabel.replace(' 2025', '').replace(' 2026', ''),
    totalScore: p.totalScore,
    estimate_accuracy: p.metrics.estimate_accuracy,
    rework_ratio: p.metrics.rework_ratio,
    deadline_hit_ratio: p.metrics.deadline_hit_ratio,
  }))

  return (
    <div className="bg-surface border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">Динамика по периодам</span>
        <CustomLegend />
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#718096' }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          {LINES.map(l => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              stroke={l.color}
              strokeWidth={l.width}
              dot={{ r: 3.5, fill: l.color, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
