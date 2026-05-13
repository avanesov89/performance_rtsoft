import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { dashboardApi, departmentsApi, metricsApi, periodsApi, DashboardEmployee, DashboardSubDept } from '../api'
import { getScoreStyle, getScoreStatus, METRIC_LABELS, METRIC_SUMMARY_LABELS } from '../lib/utils'
import { usePeriod } from '../hooks/usePeriod'
import TrendBadge from '../components/TrendBadge'
import DepartmentChart from '../components/DepartmentChart'
import { RefreshCw, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Lock, ChevronRight as Slash } from 'lucide-react'
import ErrorState from '../components/ErrorState'

type SortKey = 'score' | 'estimate_accuracy' | 'rework_ratio' | 'deadline_hit_ratio'

function MetricCell({ value, isReliable }: { value: number | null | undefined; isReliable?: boolean }) {
  const style = getScoreStyle(value, isReliable ?? (value != null))
  return (
    <span className={`inline-flex items-center font-mono text-xs font-semibold px-2 py-0.5 rounded-md border ${style.color} ${style.bg} ${style.border}`}>
      {value != null ? Math.round(value) : '—'}
    </span>
  )
}

export default function Dashboard() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const nodeId = searchParams.get('nodeId') ?? undefined

  const [sortKey, setSortKey] = useState<SortKey>('score')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [showCloseModal, setShowCloseModal] = useState(false)

  const { activePeriod, canGoPrev, canGoNext, goToPrev, goToNext, isError: periodsError } = usePeriod()

  const { data: dashboard, isLoading, isError: dashboardError, refetch } = useQuery({
    queryKey: ['dashboard', nodeId ?? null, activePeriod?.id],
    queryFn: () => dashboardApi.get(nodeId ?? null, activePeriod?.id),
    enabled: !!activePeriod,
  })

  const { data: metricDefs = [] } = useQuery({ queryKey: ['metric-definitions'], queryFn: metricsApi.getDefinitions })

  const historyNodeId = nodeId ?? 'root'
  const { data: deptHistory } = useQuery({
    queryKey: ['dept-history', historyNodeId, activePeriod?.id],
    queryFn: () => departmentsApi.getHistory(historyNodeId, activePeriod?.id),
    enabled: !!activePeriod,
  })

  const recalc = useMutation({
    mutationFn: () => metricsApi.recalculate(activePeriod?.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['dept-history'] })
    },
  })

  const closePeriodMutation = useMutation({
    mutationFn: () => periodsApi.close(activePeriod!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['periods'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['dept-history'] })
      setShowCloseModal(false)
    },
  })

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const navigateToNode = (id: string | null) => {
    if (id === null) {
      const params = new URLSearchParams(searchParams)
      params.delete('nodeId')
      setSearchParams(params)
    } else {
      const params = new URLSearchParams(searchParams)
      params.set('nodeId', id)
      setSearchParams(params)
    }
  }

  const canClose = activePeriod && !activePeriod.isCurrent && !activePeriod.isClosed

  const sortedSubDepts = [...(dashboard?.subDepartments ?? [])].sort((a, b) => {
    if (sortKey !== 'score') return 0
    if (a.totalScore == null && b.totalScore == null) return 0
    if (a.totalScore == null) return 1
    if (b.totalScore == null) return -1
    return sortDir === 'desc' ? b.totalScore - a.totalScore : a.totalScore - b.totalScore
  })

  const sortedEmployees = [...(dashboard?.directEmployees ?? [])].sort((a, b) => {
    let av: number, bv: number
    if (sortKey === 'score') {
      av = a.totalScore ?? -1
      bv = b.totalScore ?? -1
    } else {
      av = (a.metrics[sortKey] as any)?.normalizedValue ?? -1
      bv = (b.metrics[sortKey] as any)?.normalizedValue ?? -1
    }
    return sortDir === 'desc' ? bv - av : av - bv
  })

  const summary = dashboard?.summary
  const deptTrend = (key: 'score' | 'estimate_accuracy' | 'rework_ratio' | 'deadline_hit_ratio'): number | null => {
    if (!deptHistory || deptHistory.periods.length < 2) return null
    const ps = deptHistory.periods
    const cur = ps[ps.length - 1]
    const prev = ps[ps.length - 2]
    const c = key === 'score' ? cur.averageScore : cur.metrics[key]
    const p = key === 'score' ? prev.averageScore : prev.metrics[key]
    if (c == null || p == null) return null
    return c - p
  }

  if (periodsError || dashboardError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading || !activePeriod) return <Loader />

  const breadcrumbs = dashboard?.context.breadcrumbs ?? [{ id: null, name: 'Компания' }]
  const hasSubDepts = sortedSubDepts.length > 0
  const hasDirectEmps = sortedEmployees.length > 0
  const isEmpty = !hasSubDepts && !hasDirectEmps

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-syne text-2xl font-bold text-text-primary">
            {nodeId ? `Эффективность: ${dashboard?.context.name ?? ''}` : 'Дашборд по компании'}
          </h1>
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
            {breadcrumbs.map((crumb, i) => {
              const isLast = i === breadcrumbs.length - 1
              return (
                <span key={crumb.id ?? 'root'} className="flex items-center gap-1">
                  {i > 0 && <Slash size={12} className="text-text-muted/40" />}
                  {isLast ? (
                    <span className="text-sm font-medium text-text-primary">{crumb.name}</span>
                  ) : (
                    <button
                      onClick={() => navigateToNode(crumb.id)}
                      className="text-sm text-text-muted hover:text-accent transition-colors"
                    >
                      {crumb.name}
                    </button>
                  )}
                </span>
              )
            })}
          </div>
          {/* Period switcher */}
          <div className="flex items-center gap-2 mt-2">
            <button onClick={goToPrev} disabled={!canGoPrev} className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
            <span className="text-sm text-text-muted font-medium min-w-[120px] text-center">
              {activePeriod.label}
              {activePeriod.isClosed && <Lock size={11} className="inline ml-1.5 mb-0.5 text-text-muted/60" />}
            </span>
            <button onClick={goToNext} disabled={!canGoNext} className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
            {canClose && (
              <button onClick={() => setShowCloseModal(true)} className="ml-2 flex items-center gap-1.5 px-3 py-1 text-xs text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">
                <Lock size={12} /> Закрыть период
              </button>
            )}
          </div>
        </div>
        <button
          onClick={() => recalc.mutate()}
          disabled={recalc.isPending || activePeriod.isClosed}
          className="flex items-center gap-2 px-4 py-2 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-all disabled:opacity-40"
        >
          <RefreshCw size={14} className={recalc.isPending ? 'animate-spin' : ''} />
          Пересчитать
        </button>
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="flex flex-wrap gap-3 items-stretch">
          <ScoreSummaryCard
            label="Итоговая оценка"
            value={summary.totalScore}
            isReliable={summary.totalScore != null}
            trend={deptTrend('score')}
            extra={`${summary.reliableEmployees} / ${summary.totalEmployees} сотрудников`}
            large
          />
          {metricDefs.map((def) => (
            <ScoreSummaryCard
              key={def.code}
              label={METRIC_SUMMARY_LABELS[def.code] ?? def.name}
              value={summary.metrics[def.code as keyof typeof summary.metrics]}
              isReliable={summary.metrics[def.code as keyof typeof summary.metrics] != null}
              trend={deptTrend(def.code as 'estimate_accuracy' | 'rework_ratio' | 'deadline_hit_ratio')}
            />
          ))}
        </div>
      )}

      {/* Chart */}
      {deptHistory && <DepartmentChart periods={deptHistory.periods} />}

      {/* Sub-departments section */}
      {hasSubDepts && (
        <div>
          <h2 className="font-syne font-semibold text-text-primary mb-3">Подотделы</h2>
          <div className="border border-border rounded-xl overflow-hidden bg-surface">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface-2/60">
                  <th className="text-left text-xs font-semibold text-text-muted px-4 py-3">Отдел</th>
                  {metricDefs.map((def) => (
                    <th key={def.code} className="px-3 py-3 text-center text-xs font-semibold text-text-muted">
                      {METRIC_LABELS[def.code]}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center">
                    <button onClick={() => handleSort('score')} className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-text-primary transition-colors">
                      Итог {sortKey === 'score' ? (sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />) : null}
                    </button>
                  </th>
                  <th className="text-center text-xs font-semibold text-text-muted px-3 py-3">Сотрудников</th>
                </tr>
              </thead>
              <tbody>
                {sortedSubDepts.map((dept) => (
                  <SubDeptRow key={dept.id} dept={dept} onNavigate={navigateToNode} activePeriodId={activePeriod.id} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employees section */}
      {hasDirectEmps && (
        <div>
          <h2 className="font-syne font-semibold text-text-primary mb-3">Сотрудники</h2>
          <EmployeeTable
            employees={sortedEmployees}
            metricDefs={metricDefs}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            activePeriodId={activePeriod.id}
          />
        </div>
      )}

      {isEmpty && (
        <div className="border border-dashed border-border rounded-2xl p-16 text-center">
          <p className="text-text-muted text-sm">В этом отделе пока нет ни подотделов, ни сотрудников.</p>
          <p className="text-text-muted/60 text-xs mt-1">Добавьте через раздел «Структура».</p>
        </div>
      )}

      {/* Close period modal */}
      {showCloseModal && activePeriod && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
            <h3 className="font-syne font-semibold text-text-primary mb-2">Закрыть период?</h3>
            <p className="text-sm text-text-muted mb-1">Период: <span className="text-text-primary font-medium">{activePeriod.label}</span></p>
            <p className="text-sm text-text-muted mb-6">После закрытия редактирование задач будет недоступно.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowCloseModal(false)} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">Отмена</button>
              <button onClick={() => closePeriodMutation.mutate()} disabled={closePeriodMutation.isPending}
                className="flex-1 px-4 py-2.5 text-sm bg-warning/20 text-warning border border-warning/30 rounded-lg hover:bg-warning/30 transition-colors disabled:opacity-50">
                {closePeriodMutation.isPending ? 'Закрытие...' : 'Закрыть период'}
              </button>
            </div>
            {closePeriodMutation.isError && (
              <p className="text-xs text-danger mt-3 text-center">{(closePeriodMutation.error as any)?.response?.data?.error ?? 'Ошибка'}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SubDeptRow({ dept, onNavigate, activePeriodId }: { dept: DashboardSubDept; onNavigate: (id: string) => void; activePeriodId: string }) {
  const scoreStyle = getScoreStyle(dept.totalScore, dept.totalScore != null)
  return (
    <tr className="border-b border-border/50 hover:bg-surface-2/40 transition-colors cursor-pointer" onClick={() => onNavigate(dept.id)}>
      <td className="px-4 py-3">
        <span className="font-medium text-text-primary hover:text-accent transition-colors">
          {dept.name}
        </span>
      </td>
      {(['estimate_accuracy', 'rework_ratio', 'deadline_hit_ratio'] as const).map((code) => (
        <td key={code} className="px-3 py-3 text-center">
          <MetricCell value={dept.metrics[code]} isReliable={dept.metrics[code] != null} />
        </td>
      ))}
      <td className="px-3 py-3 text-center">
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className={`inline-flex items-center font-mono text-sm font-bold px-3 py-1 rounded-lg border ${scoreStyle.color} ${scoreStyle.bg} ${scoreStyle.border}`}>
            {dept.totalScore != null ? Math.round(dept.totalScore) : '—'}
          </span>
          {dept.trend?.totalScore != null && <TrendBadge value={dept.trend.totalScore} />}
        </div>
      </td>
      <td className="px-3 py-3 text-center text-sm text-text-muted">
        {dept.totalEmployees}
        {dept.reliableEmployees < dept.totalEmployees && (
          <span className="text-text-muted/50 text-xs"> ({dept.reliableEmployees} дост.)</span>
        )}
      </td>
    </tr>
  )
}

function EmployeeTable({
  employees, metricDefs, sortKey, sortDir, onSort, activePeriodId
}: {
  employees: DashboardEmployee[]
  metricDefs: any[]
  sortKey: SortKey
  sortDir: 'asc' | 'desc'
  onSort: (k: SortKey) => void
  activePeriodId: string
}) {
  return (
    <div className="border border-border rounded-xl overflow-hidden bg-surface">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border bg-surface-2/60">
            <th className="text-left text-xs font-semibold text-text-muted px-4 py-3">Сотрудник</th>
            <th className="text-left text-xs font-semibold text-text-muted px-4 py-3">Должность</th>
            {metricDefs.map((def) => (
              <th key={def.code} className="px-3 py-3 text-center">
                <button onClick={() => onSort(def.code as SortKey)} className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-text-primary transition-colors">
                  {METRIC_LABELS[def.code]}
                  {sortKey === def.code ? (sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />) : null}
                </button>
              </th>
            ))}
            <th className="px-3 py-3 text-center">
              <button onClick={() => onSort('score')} className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-text-primary transition-colors">
                Итог {sortKey === 'score' ? (sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />) : null}
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp) => {
            const scoreStyle = getScoreStyle(emp.totalScore, emp.totalScore != null)
            return (
              <tr key={emp.id} className="border-b border-border/50 hover:bg-surface-2/40 transition-colors">
                <td className="px-4 py-3">
                  <Link to={`/employees/${emp.id}?periodId=${activePeriodId}`} className="font-medium text-text-primary hover:text-accent transition-colors">
                    {emp.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-sm text-text-muted">{emp.position || '—'}</td>
                {metricDefs.map((def) => (
                  <td key={def.code} className="px-3 py-3 text-center">
                    <MetricCell value={(emp.metrics[def.code] as any)?.normalizedValue} isReliable={(emp.metrics[def.code] as any)?.isReliable} />
                  </td>
                ))}
                <td className="px-3 py-3 text-center">
                  <div className="inline-flex flex-col items-center gap-0.5">
                    <span className={`inline-flex items-center font-mono text-sm font-bold px-3 py-1 rounded-lg border ${scoreStyle.color} ${scoreStyle.bg} ${scoreStyle.border}`}>
                      {emp.totalScore != null ? Math.round(emp.totalScore) : '—'}
                    </span>
                    {emp.trend?.totalScore != null && <TrendBadge value={emp.trend.totalScore} />}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ScoreSummaryCard({
  label, value, isReliable, trend, extra, large = false,
}: {
  label: string; value: number | null; isReliable: boolean; trend?: number | null; extra?: string; large?: boolean
}) {
  const status = getScoreStatus(value, isReliable ? undefined : false)
  const hasData = value != null && isReliable

  return (
    <div className={`${large ? 'flex-[2_2_0] min-w-[200px]' : 'flex-1 min-w-[148px]'} rounded-xl border p-5 flex flex-col justify-between ${hasData ? `${status.bg} ${status.border}` : 'bg-surface border-border'}`}>
      <div className="text-[11px] font-semibold text-text-muted uppercase tracking-widest leading-tight">{label}</div>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className={`font-mono font-bold leading-none ${large ? 'text-5xl' : 'text-4xl'} ${hasData ? status.color : 'text-gray-300'}`}>
            {hasData ? Math.round(value!) : '—'}
          </span>
          {hasData && <span className={`font-mono ${large ? 'text-base' : 'text-sm'} font-medium leading-none ${status.color} opacity-50`}>/ 100</span>}
        </div>
        <div className={`mt-1.5 text-[11px] font-bold ${large ? 'uppercase tracking-widest' : 'tracking-wide'} ${hasData ? status.color : 'text-gray-400'}`}>
          {hasData ? (large ? status.label : status.shortLabel) : 'Нет данных'}
        </div>
        {extra && <div className="mt-1 text-[10px] text-text-muted/60">{extra}</div>}
        {trend != null && (
          <div className="mt-1.5">
            <TrendBadge value={trend} />
            <span className="text-[10px] text-text-muted/50 ml-1">vs прошлый месяц</span>
          </div>
        )}
      </div>
    </div>
  )
}

function Loader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
    </div>
  )
}
