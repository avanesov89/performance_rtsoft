import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { tasksApi, Task, Employee } from '../api'
import { X } from 'lucide-react'

interface Props {
  employeeId?: string
  employees?: Employee[]
  onClose: () => void
  task?: Task
}

export default function AddTaskModal({ employeeId, employees, onClose, task }: Props) {
  const qc = useQueryClient()
  const [title, setTitle] = useState(task?.title ?? '')
  const [deadline, setDeadline] = useState(task?.deadline ?? '')
  const [closedAt, setClosedAt] = useState(task?.closedAt ?? '')
  const [estimateHours, setEstimateHours] = useState(task?.estimateHours?.toString() ?? '')
  const [actualHours, setActualHours] = useState(task?.actualHours?.toString() ?? '')
  const [returnsCount, setReturnsCount] = useState(task?.returnsCount?.toString() ?? '0')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    employeeId ?? task?.employee?.id ?? employees?.[0]?.id ?? ''
  )

  const resolvedEmployeeId = employeeId ?? selectedEmployeeId

  const mutation = useMutation({
    mutationFn: (data: any) =>
      task ? tasksApi.update(task.id, data) : tasksApi.create(resolvedEmployeeId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee', resolvedEmployeeId] })
      qc.invalidateQueries({ queryKey: ['employees'] })
      qc.invalidateQueries({ queryKey: ['tasks'] })
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({
      title,
      deadline,
      closedAt: closedAt || null,
      estimateHours: estimateHours ? parseFloat(estimateHours) : null,
      actualHours: actualHours ? parseFloat(actualHours) : null,
      returnsCount: parseInt(returnsCount) || 0,
    })
  }

  const inputCls = "w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors"

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-2xl w-full max-w-lg mx-4 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-surface">
          <h2 className="font-syne font-semibold text-text-primary">
            {task ? 'Редактировать задачу' : 'Добавить задачу'}
          </h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary p-1 rounded-md hover:bg-surface-2 transition-colors">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!employeeId && !task && employees && employees.length > 0 && (
            <div>
              <label className="block text-sm text-text-muted mb-1.5">Сотрудник *</label>
              <select required value={selectedEmployeeId} onChange={(e) => setSelectedEmployeeId(e.target.value)} className={inputCls}>
                <option value="" disabled>Выберите сотрудника</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm text-text-muted mb-1.5">Название *</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="Реализация авторизации" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-text-muted mb-1.5">Дедлайн *</label>
              <input type="date" required value={deadline} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm text-text-muted mb-1.5">Дата закрытия</label>
              <input type="date" value={closedAt} onChange={(e) => setClosedAt(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-text-muted mb-3 font-medium uppercase tracking-wider">Трудозатраты</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-text-muted mb-1.5">Оценка, ч</label>
                <input type="number" min="0.5" step="0.5" value={estimateHours} onChange={(e) => setEstimateHours(e.target.value)} className={inputCls} placeholder="8" />
                <p className="text-xs text-text-muted/70 mt-1">Плановое время</p>
              </div>
              <div>
                <label className="block text-sm text-text-muted mb-1.5">Факт, ч</label>
                <input type="number" min="0" step="0.5" value={actualHours} onChange={(e) => setActualHours(e.target.value)} className={inputCls} placeholder="9.5" />
                <p className="text-xs text-text-muted/70 mt-1">Фактическое время</p>
              </div>
              <div>
                <label className="block text-sm text-text-muted mb-1.5">Возвраты</label>
                <input type="number" min="0" step="1" value={returnsCount} onChange={(e) => setReturnsCount(e.target.value)} className={inputCls} placeholder="0" />
                <p className="text-xs text-text-muted/70 mt-1">Раз в работу</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">
              Отмена
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 px-4 py-2.5 text-sm bg-accent/20 text-accent border border-accent/30 rounded-lg hover:bg-accent/30 transition-colors disabled:opacity-50">
              {mutation.isPending ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
