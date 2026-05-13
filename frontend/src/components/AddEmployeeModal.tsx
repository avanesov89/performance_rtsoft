import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeesApi, departmentsApi, Employee } from '../api'
import { X } from 'lucide-react'

interface Props {
  onClose: () => void
  employee?: Employee
}

export default function AddEmployeeModal({ onClose, employee }: Props) {
  const qc = useQueryClient()
  const { data: tree } = useQuery({
    queryKey: ['dept-tree'],
    queryFn: departmentsApi.getTree,
  })

  const nodes = tree?.nodes ?? []

  const [fullName, setFullName] = useState(employee?.fullName ?? '')
  const [position, setPosition] = useState(employee?.position ?? '')
  const [departmentId, setDepartmentId] = useState(employee?.departmentId ?? '')

  const mutation = useMutation({
    mutationFn: (data: { fullName: string; position?: string; departmentId?: string }) =>
      employee
        ? employeesApi.update(employee.id, data)
        : employeesApi.create({ fullName: data.fullName, position: data.position, departmentId: data.departmentId ?? '' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!employee && !departmentId) return
    mutation.mutate({ fullName, position: position || undefined, departmentId: departmentId || undefined })
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-2xl w-full max-w-md mx-4 animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-syne font-semibold text-text-primary">
            {employee ? 'Редактировать сотрудника' : 'Добавить сотрудника'}
          </h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors p-1 rounded-md hover:bg-surface-2">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm text-text-muted mb-1.5">ФИО *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors"
              placeholder="Иван Иванов"
            />
          </div>
          <div>
            <label className="block text-sm text-text-muted mb-1.5">Должность</label>
            <input
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors"
              placeholder="Senior Developer"
            />
          </div>
          <div>
            <label className="block text-sm text-text-muted mb-1.5">Отдел {!employee && '*'}</label>
            <select
              required={!employee}
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-text-primary text-sm focus:outline-none focus:border-accent/50 transition-colors"
            >
              {!employee && <option value="">— Выберите отдел —</option>}
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {'  '.repeat(n.level)}{n.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">
              Отмена
            </button>
            <button type="submit" disabled={mutation.isPending}
              className="flex-1 px-4 py-2.5 text-sm bg-accent/20 text-accent border border-accent/30 rounded-lg hover:bg-accent/30 transition-colors disabled:opacity-50">
              {mutation.isPending ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
