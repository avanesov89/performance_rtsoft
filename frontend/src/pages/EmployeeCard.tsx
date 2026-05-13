import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeesApi, metricsApi, tasksApi, departmentsApi, Task, DepartmentNode } from '../api'
import { getScoreStyle, getTaskStatus, METRIC_LABELS } from '../lib/utils'
import { usePeriod } from '../hooks/usePeriod'
import AddTaskModal from '../components/AddTaskModal'
import TrendBadge from '../components/TrendBadge'
import EmployeeChart from '../components/EmployeeChart'
import { ArrowLeft, Plus, Pencil, Trash2, AlertTriangle, Lock, ChevronLeft, ChevronRight } from 'lucide-react'
import ErrorState from '../components/ErrorState'

export default function EmployeeCard() {
  const { id } = useParams<{ id: string }>()
  const { activePeriod, canGoPrev, canGoNext, goToPrev, goToNext } = usePeriod()
  const periodId = activePeriod?.id
  const qc = useQueryClient()
  const [showAddTask, setShowAddTask] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<string | null>(null)

  const { data: employee, isLoading, isError, refetch } = useQuery({
    queryKey: ['employee', id, periodId],
    queryFn: () => employeesApi.getById(id!, periodId),
    enabled: !!id,
  })
  const { data: metricDefs = [] } = useQuery({
    queryKey: ['metric-definitions'],
    queryFn: metricsApi.getDefinitions,
  })
  const { data: history } = useQuery({
    queryKey: ['employee-history', id, periodId],
    queryFn: () => employeesApi.getHistory(id!, periodId),
    enabled: !!id,
  })

  const { data: tree } = useQuery({
    queryKey: ['dept-tree'],
    queryFn: departmentsApi.getTree,
  })

  const isPeriodClosed = activePeriod?.isClosed ?? false

  const deleteTask = useMutation({
    mutationFn: tasksApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee', id, periodId] })
      qc.invalidateQueries({ queryKey: ['employee-history', id] })
      qc.invalidateQueries({ queryKey: ['employees'] })
      setDeletingTask(null)
    },
  })

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading) return <Loader />
  if (!employee) return <div className="text-text-muted">Сотрудник не найден</div>

  const score = employee.score
  const scoreStyle = getScoreStyle(score?.totalScore, score?.isReliable)
  const trend = employee.trend

  const backLink = periodId ? `/employees?periodId=${periodId}` : '/employees'
  const periodLabel = activePeriod?.label ?? null

  // Build department hierarchy path for this employee
  const deptPath: Array<{ id: string; name: string }> = []
  if (tree?.nodes && employee.departmentId) {
    const nodeMap = new Map<string, DepartmentNode>(tree.nodes.map((n) => [n.id, n]))
    let current: DepartmentNode | undefined = nodeMap.get(employee.departmentId)
    while (current) {
      deptPath.unshift({ id: current.id, name: current.name })
      current = current.parentId ? nodeMap.get(current.parentId) : undefined
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link to={backLink} className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-text-primary transition-colors">
          <ArrowLeft size={14} /> Сотрудники
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={goToPrev}
            disabled={!canGoPrev}
            className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Предыдущий период"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-mono text-text-muted border border-border px-3 py-1 rounded-md bg-surface flex items-center gap-1.5 min-w-[110px] justify-center">
            {isPeriodClosed && <Lock size={10} className="text-text-muted/60" />}
            {periodLabel ?? '—'}
          </span>
          <button
            onClick={goToNext}
            disabled={!canGoNext}
            className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Следующий период"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Header + Score */}
      <div className="bg-surface border border-border rounded-2xl p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h1 className="font-syne text-2xl font-bold text-text-primary">{employee.fullName}</h1>
            {employee.position && <p className="text-text-muted text-sm mt-1">{employee.position}</p>}
            {deptPath.length > 0 && (
              <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                {deptPath.map((d, i) => (
                  <span key={d.id} className="flex items-center gap-1">
                    {i > 0 && <span className="text-text-muted/30 text-xs">›</span>}
                    <Link
                      to={`/?nodeId=${d.id}${periodId ? `&periodId=${periodId}` : ''}`}
                      className="text-xs text-text-muted hover:text-accent transition-colors"
                    >
                      {d.name}
                    </Link>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className={`border rounded-2xl p-5 text-center min-w-[150px] ${scoreStyle.bg} ${scoreStyle.border} ${scoreStyle.glow}`}>
            <div className={`font-mono text-5xl font-bold ${scoreStyle.color}`}>
              {score?.totalScore != null && score.isReliable ? Math.round(score.totalScore) : '—'}
            </div>
            <div className={`text-xs font-medium mt-1 ${scoreStyle.color}`}>{scoreStyle.label}</div>
            {score && (
              <div className={`text-xs mt-2 ${score.isReliable ? 'text-text-muted' : 'text-warning'}`}>
                Покрытие: {score.metricsCountFilled}/{score.metricsCountTotal}
                {!score.isReliable && ' ⚠'}
              </div>
            )}
            {trend?.totalScore != null && (
              <div className="mt-2 flex flex-col items-center gap-0.5">
                <TrendBadge value={trend.totalScore} />
                <span className="text-[10px] text-text-muted/50">vs прошлый месяц</span>
              </div>
            )}
          </div>
        </div>

        {score && !score.isReliable && (
          <div className="mt-4 flex items-center gap-2 text-sm text-warning bg-warning/10 border border-warning/20 rounded-lg px-4 py-2.5">
            <AlertTriangle size={15} />
            Оценка может быть неточной — достоверных метрик менее 60% ({score.metricsCountFilled} из {score.metricsCountTotal})
          </div>
        )}
      </div>

      {/* Chart */}
      {history && history.periods.length >= 2 && (
        <EmployeeChart periods={history.periods} />
      )}

      {/* Metric breakdown */}
      <div className="grid grid-cols-3 gap-4">
        {metricDefs.map((def) => {
          const m = employee.metrics[def.code]
          const mStyle = getScoreStyle(m?.normalizedValue, m?.isReliable)
          const hasData = m?.isReliable && m.normalizedValue != null
          const reliableWeight = metricDefs
            .filter(d => employee.metrics[d.code]?.isReliable)
            .reduce((s, d) => s + d.weight, 0)
          const contribution = hasData && reliableWeight > 0
            ? ((m!.normalizedValue! * def.weight) / reliableWeight).toFixed(1)
            : null
          const metricTrend = trend?.metrics[def.code as keyof typeof trend.metrics]

          return (
            <div key={def.code} className={`bg-surface border rounded-xl p-4 ${hasData ? `${mStyle.border}` : 'border-border'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-text-primary">{METRIC_LABELS[def.code] ?? def.name}</span>
                <div className="flex items-center gap-1.5">
                  {metricTrend != null && <TrendBadge value={metricTrend} />}
                  <span className={`font-mono text-xl font-bold ${mStyle.color}`}>
                    {hasData ? Math.round(m!.normalizedValue!) : '—'}
                  </span>
                </div>
              </div>

              {hasData ? (
                <>
                  <div className="h-1.5 bg-surface-2 rounded-full mb-3">
                    <div
                      className={`h-1.5 rounded-full ${mStyle.color.replace('text-', 'bg-')}`}
                      style={{ width: `${Math.round(m!.normalizedValue!)}%` }}
                    />
                  </div>
                  <div className="space-y-1 text-xs text-text-muted">
                    {def.code === 'deadline_hit_ratio' && (
                      <div>Задач в срок: {m!.dataPointsPassed ?? 0} / {m!.dataPointsCount}</div>
                    )}
                    {def.code === 'estimate_accuracy' && (
                      <div>Среднее отклонение: {m!.rawValue != null ? `×${m!.rawValue.toFixed(2)}` : '—'}</div>
                    )}
                    {def.code === 'rework_ratio' && (
                      <div>Среднее возвратов: {m!.rawValue != null ? m!.rawValue.toFixed(2) : '—'}</div>
                    )}
                    <div style={{ marginBottom: 8 }}>Учтено задач: {m!.dataPointsCount}</div>
                    <div className="flex justify-between pt-2 mt-2 border-t border-border">
                      <span>Вес: {def.weight}%</span>
                      {contribution && <span>Вклад: {contribution}</span>}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-1 text-xs text-text-muted">
                  <div className="text-warning font-medium">Нет данных</div>
                  <div>Учтено задач: {m?.dataPointsCount ?? 0}</div>
                  <div>Нужно минимум 3 закрытых задачи</div>
                  <div className="pt-1 border-t border-border">Вес: {def.weight}%</div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Tasks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-syne font-semibold text-text-primary">
            Задачи
            {periodLabel && <span className="text-text-muted font-normal text-sm ml-1">за {periodLabel}</span>}
            <span className="text-text-muted font-normal text-sm ml-1">({employee.tasks.length})</span>
          </h2>
          <button
            onClick={() => setShowAddTask(true)}
            disabled={isPeriodClosed}
            title={isPeriodClosed ? 'Период закрыт' : undefined}
            className="flex items-center gap-2 px-3 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={14} /> Добавить задачу
          </button>
        </div>

        {employee.tasks.length === 0 ? (
          <div className="border border-dashed border-border rounded-xl p-10 text-center">
            <p className="text-text-muted text-sm mb-3">
              {periodLabel ? `Нет задач за ${periodLabel}` : 'Задач пока нет'}
            </p>
            {!isPeriodClosed && (
              <button onClick={() => setShowAddTask(true)} className="inline-flex items-center gap-2 px-3 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors">
                <Plus size={14} /> Добавить первую задачу
              </button>
            )}
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden bg-surface">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface-2/60">
                  {['Задача', 'Дедлайн', 'Закрыта', 'Оценка ч', 'Факт ч', 'Возвраты', 'Статус'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-text-muted px-3 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                  <th className="text-right text-xs font-semibold text-text-muted px-3 py-3 whitespace-nowrap"></th>
                </tr>
              </thead>
              <tbody>
                {employee.tasks.map((task) => {
                  const ts = getTaskStatus(task.deadline, task.closedAt)
                  return (
                    <tr key={task.id} className="border-b border-border/50 hover:bg-surface-2/40 transition-colors">
                      <td className="px-3 py-3 text-sm text-text-primary max-w-[200px] truncate">{task.title}</td>
                      <td className="px-3 py-3 font-mono text-xs text-text-muted">{task.deadline}</td>
                      <td className="px-3 py-3 font-mono text-xs text-text-muted">{task.closedAt || <span className="text-text-muted/40">—</span>}</td>
                      <td className="px-3 py-3 font-mono text-xs text-text-muted text-center">{task.estimateHours ?? '—'}</td>
                      <td className="px-3 py-3 font-mono text-xs text-center">
                        {task.actualHours != null && task.estimateHours != null ? (
                          <span className={task.actualHours > task.estimateHours * 1.3 ? 'text-danger' : 'text-text-muted'}>
                            {task.actualHours}
                          </span>
                        ) : <span className="text-text-muted">{task.actualHours ?? '—'}</span>}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-center">
                        <span className={task.returnsCount > 0 ? 'text-warning font-semibold' : 'text-text-muted'}>
                          {task.returnsCount}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-md ${ts.color} ${ts.bg}`}>{ts.label}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            onClick={() => !isPeriodClosed && setEditingTask(task)}
                            disabled={isPeriodClosed}
                            title={isPeriodClosed ? 'Период закрыт' : undefined}
                            className="p-1.5 text-text-muted hover:text-accent hover:bg-accent/10 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => !isPeriodClosed && setDeletingTask(task.id)}
                            disabled={isPeriodClosed}
                            title={isPeriodClosed ? 'Период закрыт' : undefined}
                            className="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(showAddTask || editingTask) && (
        <AddTaskModal
          employeeId={id!}
          task={editingTask ?? undefined}
          onClose={() => { setShowAddTask(false); setEditingTask(null) }}
        />
      )}

      {deletingTask && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
            <h3 className="font-syne font-semibold text-text-primary mb-2">Удалить задачу?</h3>
            <p className="text-sm text-text-muted mb-6">Метрики будут пересчитаны.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingTask(null)} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">Отмена</button>
              <button onClick={() => deleteTask.mutate(deletingTask)} disabled={deleteTask.isPending}
                className="flex-1 px-4 py-2.5 text-sm bg-danger/20 text-danger border border-danger/30 rounded-lg hover:bg-danger/30 transition-colors disabled:opacity-50">
                {deleteTask.isPending ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          </div>
        </div>
      )}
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
