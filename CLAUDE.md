# CLAUDE.md — Performance Tracker

Система ежемесячной оценки эффективности сотрудников по трём метрикам: точность оценки времени, доля задач в срок, среднее число возвратов.

## Стек

Node.js + Express + Prisma + SQLite (backend) · React 18 + Vite + TanStack Query + Tailwind CSS (frontend)

## Структура репозитория

```
front/
├── backend/
│   ├── src/
│   │   ├── index.ts          — точка входа Express, регистрация роутов
│   │   ├── routes/           — 7 файлов: dashboard, departments, employees, tasks, periods, metrics, metricDefinitions
│   │   ├── services/         — metricsService, historyService, departmentService, periodService
│   │   ├── lib/              — prisma client, формулы метрик
│   │   ├── seed.ts           — базовая структура (отдел, период, метрики)
│   │   ├── seed-mock.ts      — 20 сотрудников × 30 задач за текущий период
│   │   └── scripts/          — generate-historical-mocks, generate_hierarchy_mocks, migrate_v01_to_v02
│   └── prisma/
│       ├── schema.prisma     — 8 таблиц
│       └── migrations/       — 4 миграции (v0.1 → v0.3.3)
├── frontend/
│   └── src/
│       ├── pages/            — Dashboard, EmployeeCard, Employees, Tasks, Structure, Methodology, Periods
│       ├── components/       — Layout, AddTaskModal, AddEmployeeModal, DepartmentChart, EmployeeChart
│       ├── api/index.ts      — все axios-запросы к backend
│       └── hooks/usePeriod.ts — логика переключения периодов (сохраняет nodeId в URL)
└── docker-compose.yml        — только backend (порт 3001)
```

## Команды

```bash
# Backend
cd backend && npm run dev          # dev-сервер (порт 3001)
cd backend && npm run seed         # создать базовую структуру
cd backend && npx ts-node src/seed-mock.ts          # заполнить мок-данными (текущий период)
cd backend && npm run mocks:generate-history        # история Oct 2025 – Apr 2026
cd backend && npm run mocks:generate-hierarchy      # иерархия отделов

# Frontend
cd frontend && npm run dev         # dev-сервер (порт 5173)
cd frontend && npm run build       # production-сборка в dist/
```

## Ключевые соглашения

- **ID** — UUID v4 везде, генерируется на backend через `uuidv4()`
- **Периоды** — месячные (`periodType: 'month'`); у закрытого периода `isClosed: true`; задачи редактируются только в открытом периоде
- **URL дашборда** — `/?periodId=<uuid>&nodeId=<uuid>`; `nodeId` отсутствует → корень компании
- **Метрики** считаются через `calculateAllMetricsForEmployee(employeeId, periodId)` в `metricsService.ts`; при < 5 задач — `isReliable: false`, оценка не показывается
- **История** — по умолчанию 6 последних периодов (`|| 6` в routes/departments.ts и routes/employees.ts)
- **Иерархия** — самоссылающаяся: `Department.parentId → Department.id`; `level` хранится явно
- **Сборка** — фронт собирается в `frontend/dist/`, бэкенд не раздаёт статику

## Таблицы БД (8)

`departments` · `employees` · `reporting_periods` · `tasks` · `metric_definitions` · `department_metric_profiles` · `employee_metric_values` · `employee_performance_scores`
