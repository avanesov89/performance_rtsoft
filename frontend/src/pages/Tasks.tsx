import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { employeesApi, tasksApi, Task } from '../api'
import AddTaskModal from '../components/AddTaskModal'
import { getTaskStatus } from '../lib/utils'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import ErrorState from '../components/ErrorState'

export default function Tasks() {
  const qc = useQueryClient()
  const [filterEmployee, setFilterEmployee] = useState<string>('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<string | null>(null)

  const { data: tasks = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['tasks'],
    queryFn: tasksApi.getAll,
  })
  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: () => employeesApi.getAll(),
  })

  const deleteTask = useMutation({
    mutationFn: tasksApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['employees'] })
      setDeletingTask(null)
    },
  })

  const filtered = filterEmployee ? tasks.filter((t) => t.employee?.id === filterEmployee) : tasks

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading) return <PageLoader />

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-syne text-2xl font-bold text-text-primary">Все задачи</h1>
          <p className="text-sm text-text-muted mt-0.5">{filtered.length} задач</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          disabled={employees.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors disabled:opacity-40"
        >
          <Plus size={14} />
          Добавить задачу
        </button>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <select
          value={filterEmployee}
          onChange={(e) => setFilterEmployee(e.target.value)}
          className="bg-surface border border-border text-text-primary text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-accent/50"
        >
          <option value="">Все сотрудники</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.fullName}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-border border-dashed rounded-xl p-10 text-center">
          <p className="text-text-muted text-sm">Задач нет</p>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface/50">
                {['Задача', 'Сотрудник', 'Дедлайн', 'Закрыта', 'Статус'].map((h) => (
                  <th key={h} className="text-left text-xs font-medium text-text-muted px-4 py-3">
                    {h}
                  </th>
                ))}
                <th className="text-right text-xs font-medium text-text-muted px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((task) => {
                const ts = getTaskStatus(task.deadline, task.closedAt)
                return (
                  <tr key={task.id} className="border-b border-border/50 hover:bg-surface/60 transition-colors">
                    <td className="px-4 py-3 text-sm text-text-primary max-w-xs truncate">{task.title}</td>
                    <td className="px-4 py-3 text-sm">
                      {task.employee ? (
                        <Link to={`/employees/${task.employee.id}`} className="text-text-muted hover:text-accent transition-colors">
                          {task.employee.fullName}
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-text-muted">{task.deadline}</td>
                    <td className="px-4 py-3 font-mono text-sm text-text-muted">
                      {task.closedAt || <span className="text-text-muted/40">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-md ${ts.color} ${ts.bg}`}>{ts.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button
                          onClick={() => setEditingTask(task)}
                          className="p-1.5 text-text-muted hover:text-accent hover:bg-accent/10 rounded-md transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => setDeletingTask(task.id)}
                          className="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-md transition-colors"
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

      {(showAddModal || editingTask) && (
        <AddTaskModal
          employeeId={editingTask?.employee?.id}
          employees={!editingTask ? employees : undefined}
          task={editingTask ?? undefined}
          onClose={() => { setShowAddModal(false); setEditingTask(null) }}
        />
      )}

      {deletingTask && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
            <h3 className="font-syne font-semibold text-text-primary mb-2">Удалить задачу?</h3>
            <p className="text-sm text-text-muted mb-6">Метрика сотрудника будет пересчитана.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingTask(null)} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">Отмена</button>
              <button
                onClick={() => deleteTask.mutate(deletingTask)}
                disabled={deleteTask.isPending}
                className="flex-1 px-4 py-2.5 text-sm bg-danger/20 text-danger border border-danger/30 rounded-lg hover:bg-danger/30 transition-colors disabled:opacity-50"
              >
                {deleteTask.isPending ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
    </div>
  )
}
