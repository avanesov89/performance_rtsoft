import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { employeesApi, Employee } from '../api'
import AddEmployeeModal from '../components/AddEmployeeModal'
import { UserPlus, Pencil, Trash2, ExternalLink } from 'lucide-react'
import ErrorState from '../components/ErrorState'

export default function Employees() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const { data: employees = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['employees'],
    queryFn: () => employeesApi.getAll(),
  })

  const deleteMutation = useMutation({
    mutationFn: employeesApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] })
      setDeleting(null)
    },
  })

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading) return <PageLoader />

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-syne text-2xl font-bold text-text-primary">Сотрудники</h1>
          <p className="text-sm text-text-muted mt-0.5">{employees.length} сотрудников в отделе</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors"
        >
          <UserPlus size={14} />
          Добавить
        </button>
      </div>

      {employees.length === 0 ? (
        <div className="border border-border border-dashed rounded-2xl p-16 text-center">
          <p className="text-text-muted text-sm mb-4">Список сотрудников пуст</p>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors"
          >
            <UserPlus size={14} />
            Добавить первого сотрудника
          </button>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface/50">
                {['ФИО', 'Должность'].map((h) => (
                  <th key={h} className="text-left text-xs font-medium text-text-muted px-4 py-3">
                    {h}
                  </th>
                ))}
                <th className="text-right text-xs font-medium text-text-muted px-4 py-3">Действия</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} className="border-b border-border/50 hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      to={`/employees/${emp.id}`}
                      className="flex items-center gap-1.5 font-medium text-text-primary hover:text-accent transition-colors group"
                    >
                      {emp.fullName}
                      <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-muted">{emp.position || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setEditing(emp)}
                        className="p-1.5 text-text-muted hover:text-accent hover:bg-accent/10 rounded-md transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleting(emp.id)}
                        className="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-md transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(showAdd || editing) && (
        <AddEmployeeModal
          employee={editing ?? undefined}
          onClose={() => { setShowAdd(false); setEditing(null) }}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
            <h3 className="font-syne font-semibold text-text-primary mb-2">Удалить сотрудника?</h3>
            <p className="text-sm text-text-muted mb-6">
              Все задачи и метрики сотрудника будут удалены.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleting(null)}
                className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleting)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 text-sm bg-danger/20 text-danger border border-danger/30 rounded-lg hover:bg-danger/30 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Удаление...' : 'Удалить'}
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
