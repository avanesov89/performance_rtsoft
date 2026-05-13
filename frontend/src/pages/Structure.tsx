import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { departmentsApi, DepartmentNode } from '../api'
import { Plus, Pencil, Trash2, AlertCircle } from 'lucide-react'
import ErrorState from '../components/ErrorState'

interface DeptFormData {
  name: string
  parentId: string | null
}

export default function Structure() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const { data: tree, isLoading, isError, refetch } = useQuery({
    queryKey: ['dept-tree'],
    queryFn: departmentsApi.getTree,
  })

  const nodes = tree?.nodes ?? []

  // For form: exclude self and its descendants
  function getSelectableParents(excludeId?: string): DepartmentNode[] {
    if (!excludeId) return nodes
    const excluded = new Set<string>()
    function markDescendants(id: string) {
      excluded.add(id)
      nodes.filter((n) => n.parentId === id).forEach((n) => markDescendants(n.id))
    }
    markDescendants(excludeId)
    return nodes.filter((n) => !excluded.has(n.id))
  }

  const createMutation = useMutation({
    mutationFn: (data: DeptFormData) => departmentsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['dept-tree'] }); setShowForm(false) },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: DeptFormData }) => departmentsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['dept-tree'] }); setEditingId(null) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => departmentsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['dept-tree'] }); setDeletingId(null); setDeleteError(null) },
    onError: (e: any) => setDeleteError(e?.response?.data?.error ?? 'Ошибка удаления'),
  })

  const parentName = (parentId: string | null) => {
    if (!parentId) return '—'
    return nodes.find((n) => n.id === parentId)?.name ?? '—'
  }

  const canDelete = (node: DepartmentNode) => node.childrenCount === 0 && node.employeesCount === 0

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading) return <Loader />

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-syne text-2xl font-bold text-text-primary">Структура отделов</h1>
          <p className="text-text-muted text-sm mt-0.5">{nodes.length} {plural(nodes.length, 'отдел', 'отдела', 'отделов')}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent/20 text-accent border border-accent/30 rounded-lg text-sm hover:bg-accent/30 transition-colors"
        >
          <Plus size={14} /> Добавить отдел
        </button>
      </div>

      {nodes.length === 0 ? (
        <div className="border border-dashed border-border rounded-2xl p-16 text-center">
          <p className="text-text-muted text-sm">Отделов пока нет</p>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface-2/60">
                {['Отдел', 'Родительский отдел', 'Уровень', 'Сотрудников', 'Подотделов'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-text-muted px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
                <th className="text-right text-xs font-semibold text-text-muted px-4 py-3 whitespace-nowrap"></th>
              </tr>
            </thead>
            <tbody>
              {nodes.map((node) => (
                <tr key={node.id} className="border-b border-border/50 hover:bg-surface-2/40 transition-colors">
                  <td className="px-4 py-3">
                    <span
                      className="font-medium text-text-primary"
                      style={{ paddingLeft: node.level * 16 }}
                    >
                      {node.level > 0 && <span className="text-text-muted/40 mr-1">{'└'}</span>}
                      {node.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-muted">{parentName(node.parentId)}</td>
                  <td className="px-4 py-3 text-sm text-text-muted font-mono">{node.level}</td>
                  <td className="px-4 py-3 text-sm text-text-muted text-center">{node.employeesCount}</td>
                  <td className="px-4 py-3 text-sm text-text-muted text-center">{node.childrenCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 justify-end">
                      <button
                        onClick={() => setEditingId(node.id)}
                        className="p-1.5 text-text-muted hover:text-accent hover:bg-accent/10 rounded-md transition-colors"
                      >
                        <Pencil size={13} />
                      </button>
                      <div className="relative group">
                        <button
                          onClick={() => { if (canDelete(node)) { setDeletingId(node.id); setDeleteError(null) } }}
                          disabled={!canDelete(node)}
                          className="p-1.5 text-text-muted hover:text-danger hover:bg-danger/10 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={13} />
                        </button>
                        {!canDelete(node) && (
                          <div className="absolute right-0 top-full mt-1 z-10 hidden group-hover:block w-48 bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text-muted shadow-lg">
                            Нельзя удалить: есть {node.childrenCount > 0 ? 'подотделы' : 'сотрудники'}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <DeptModal
          title="Новый отдел"
          initial={{ name: '', parentId: null }}
          parents={nodes}
          isPending={createMutation.isPending}
          error={(createMutation.error as any)?.response?.data?.error}
          onSave={(data) => createMutation.mutate(data)}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* Edit form */}
      {editingId && (() => {
        const node = nodes.find((n) => n.id === editingId)!
        return (
          <DeptModal
            title="Редактировать отдел"
            initial={{ name: node.name, parentId: node.parentId }}
            parents={getSelectableParents(editingId)}
            isPending={updateMutation.isPending}
            error={(updateMutation.error as any)?.response?.data?.error}
            onSave={(data) => updateMutation.mutate({ id: editingId, data })}
            onClose={() => setEditingId(null)}
          />
        )
      })()}

      {/* Delete confirm */}
      {deletingId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
            <h3 className="font-syne font-semibold text-text-primary mb-2">Удалить отдел?</h3>
            <p className="text-sm text-text-muted mb-2">
              «{nodes.find((n) => n.id === deletingId)?.name}»
            </p>
            <p className="text-sm text-text-muted mb-6">Это действие необратимо.</p>
            {deleteError && (
              <div className="flex items-center gap-2 text-sm text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2 mb-4">
                <AlertCircle size={14} /> {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => { setDeletingId(null); setDeleteError(null) }} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">Отмена</button>
              <button onClick={() => deleteMutation.mutate(deletingId)} disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 text-sm bg-danger/20 text-danger border border-danger/30 rounded-lg hover:bg-danger/30 transition-colors disabled:opacity-50">
                {deleteMutation.isPending ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function DeptModal({
  title, initial, parents, isPending, error, onSave, onClose
}: {
  title: string
  initial: DeptFormData
  parents: DepartmentNode[]
  isPending: boolean
  error?: string
  onSave: (data: DeptFormData) => void
  onClose: () => void
}) {
  const [name, setName] = useState(initial.name)
  const [parentId, setParentId] = useState<string | null>(initial.parentId)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name: name.trim(), parentId })
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border rounded-2xl w-full max-w-sm mx-4 p-6 animate-slide-up">
        <h3 className="font-syne font-semibold text-text-primary mb-4">{title}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">Название</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Название отдела"
              className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder-text-muted/50 focus:outline-none focus:border-accent/60 transition-colors"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">Родительский отдел</label>
            <select
              value={parentId ?? ''}
              onChange={(e) => setParentId(e.target.value || null)}
              className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent/60 transition-colors"
            >
              <option value="">— Корневой отдел —</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {'  '.repeat(p.level)}{p.name}
                </option>
              ))}
            </select>
          </div>
          {error && (
            <div className="flex items-center gap-2 text-sm text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
              <AlertCircle size={14} /> {error}
            </div>
          )}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-2 transition-colors">Отмена</button>
            <button type="submit" disabled={isPending || !name.trim()}
              className="flex-1 px-4 py-2.5 text-sm bg-accent/20 text-accent border border-accent/30 rounded-lg hover:bg-accent/30 transition-colors disabled:opacity-50">
              {isPending ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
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

function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}
