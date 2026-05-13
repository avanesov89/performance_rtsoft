import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export interface Department {
  id: string
  name: string
  parentId: string | null
  level: number
  employeesCount: number
  childrenCount: number
}

export interface DepartmentNode {
  id: string
  name: string
  parentId: string | null
  level: number
  employeesCount: number
  childrenCount: number
}

export interface DashboardSubDept {
  id: string
  name: string
  level: number
  totalScore: number | null
  totalEmployees: number
  reliableEmployees: number
  metrics: {
    estimate_accuracy: number | null
    rework_ratio: number | null
    deadline_hit_ratio: number | null
  }
  trend: { totalScore: number | null } | null
}

export interface DashboardEmployee {
  id: string
  fullName: string
  position: string | null
  departmentId: string
  totalScore: number | null
  coverageRatio: number | null
  metrics: Record<string, MetricValue>
  trend: TrendData | null
}

export interface DashboardData {
  context: {
    nodeId: string | null
    name: string
    breadcrumbs: Array<{ id: string | null; name: string }>
  }
  summary: {
    totalScore: number | null
    totalEmployees: number
    reliableEmployees: number
    metrics: {
      estimate_accuracy: number | null
      rework_ratio: number | null
      deadline_hit_ratio: number | null
    }
    trend: {
      totalScore: number | null
      metrics: {
        estimate_accuracy: number | null
        rework_ratio: number | null
        deadline_hit_ratio: number | null
      }
    } | null
  }
  subDepartments: DashboardSubDept[]
  directEmployees: DashboardEmployee[]
}

export interface MetricValue {
  rawValue: number | null
  normalizedValue: number | null
  dataPointsCount: number
  dataPointsPassed: number | null
  isReliable: boolean
}

export interface ScoreData {
  totalScore: number | null
  metricsCountTotal: number
  metricsCountFilled: number
  coverageRatio: number
  isReliable: boolean
}

export interface TrendData {
  totalScore: number | null
  metrics: {
    estimate_accuracy: number | null
    rework_ratio: number | null
    deadline_hit_ratio: number | null
  }
}

export interface Employee {
  id: string
  fullName: string
  position: string | null
  departmentId: string
  metrics: Record<string, MetricValue>
  score: ScoreData | null
  trend: TrendData | null
}

export interface HistoryPeriodPoint {
  periodId: string
  periodLabel: string
  totalScore: number | null
  metrics: {
    estimate_accuracy: number | null
    rework_ratio: number | null
    deadline_hit_ratio: number | null
  }
}

export interface EmployeeHistory {
  employeeId: string
  periods: HistoryPeriodPoint[]
}

export interface DeptHistoryPeriodPoint {
  periodId: string
  periodLabel: string
  averageScore: number | null
  metrics: {
    estimate_accuracy: number | null
    rework_ratio: number | null
    deadline_hit_ratio: number | null
  }
}

export interface DepartmentHistory {
  departmentId: string
  departmentName: string
  periods: DeptHistoryPeriodPoint[]
}

export interface Task {
  id: string
  title: string
  deadline: string
  closedAt: string | null
  isCompletedInTime: boolean
  estimateHours: number | null
  actualHours: number | null
  returnsCount: number
  employee?: { id: string; fullName: string }
}

export interface EmployeeWithTasks extends Employee {
  tasks: Task[]
}

export interface Period {
  id: string
  label: string
  periodStart: string
  periodEnd: string
  isClosed: boolean
  isCurrent: boolean
}

export interface MetricDefinition {
  id: string
  code: string
  name: string
  description: string | null
  weight: number
  sortOrder: number | null
}

export const departmentsApi = {
  getAll: (parentId?: string | null) =>
    api.get<Department[]>('/departments', { params: parentId !== undefined ? { parentId: parentId ?? 'null' } : {} }).then((r) => r.data),
  getTree: () => api.get<{ nodes: DepartmentNode[] }>('/departments/tree').then((r) => r.data),
  getHistory: (id: string, endPeriodId?: string) =>
    api.get<DepartmentHistory>(`/departments/${id}/history`, { params: endPeriodId ? { endPeriodId } : {} }).then((r) => r.data),
  create: (data: { name: string; parentId: string | null }) =>
    api.post<Department>('/departments', data).then((r) => r.data),
  update: (id: string, data: { name?: string; parentId?: string | null }) =>
    api.put<Department>(`/departments/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/departments/${id}`),
}

export const dashboardApi = {
  get: (nodeId?: string | null, periodId?: string) =>
    api.get<DashboardData>('/dashboard', { params: { ...(nodeId ? { nodeId } : {}), ...(periodId ? { periodId } : {}) } }).then((r) => r.data),
}

export const periodsApi = {
  getCurrent: () => api.get<Period>('/periods/current').then((r) => r.data),
  getAll: () => api.get<Period[]>('/periods').then((r) => r.data),
  close: (id: string) => api.post<Period>(`/periods/${id}/close`).then((r) => r.data),
}

export const employeesApi = {
  getAll: (periodId?: string) => api.get<Employee[]>('/employees', { params: periodId ? { periodId } : {} }).then((r) => r.data),
  getById: (id: string, periodId?: string) => api.get<EmployeeWithTasks>(`/employees/${id}`, { params: periodId ? { periodId } : {} }).then((r) => r.data),
  getHistory: (id: string, endPeriodId?: string) =>
    api.get<EmployeeHistory>(`/employees/${id}/history`, { params: endPeriodId ? { endPeriodId } : {} }).then((r) => r.data),
  create: (data: { fullName: string; position?: string; departmentId: string }) =>
    api.post<Employee>('/employees', data).then((r) => r.data),
  update: (id: string, data: { fullName?: string; position?: string; departmentId?: string }) =>
    api.put<Employee>(`/employees/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/employees/${id}`),
}

export const tasksApi = {
  getByEmployee: (employeeId: string) =>
    api.get<Task[]>(`/employees/${employeeId}/tasks`).then((r) => r.data),
  getAll: () => api.get<Task[]>('/tasks').then((r) => r.data),
  create: (
    employeeId: string,
    data: { title: string; deadline: string; closedAt?: string | null; estimateHours?: number | null; actualHours?: number | null; returnsCount?: number }
  ) => api.post<Task>(`/employees/${employeeId}/tasks`, data).then((r) => r.data),
  update: (
    id: string,
    data: { title?: string; deadline?: string; closedAt?: string | null; estimateHours?: number | null; actualHours?: number | null; returnsCount?: number }
  ) => api.put<Task>(`/tasks/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
}

export const metricsApi = {
  recalculate: (periodId?: string) =>
    api.post<{ recalculated: number }>('/metrics/recalculate', null, { params: periodId ? { periodId } : {} }).then((r) => r.data),
  getDefinitions: () =>
    api.get<MetricDefinition[]>('/metric-definitions').then((r) => r.data),
}
