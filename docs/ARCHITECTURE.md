# Архитектура — Performance Tracker

## Общая схема

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                    │
│  React 18 + Vite · TanStack Query · Tailwind CSS           │
│  http://localhost:5173                                      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP REST /api/*
                         │ (axios, baseURL: '/api')
┌────────────────────────▼────────────────────────────────────┐
│  Node.js + Express + TypeScript                             │
│  http://localhost:3001                                      │
│                                                             │
│  routes/ → services/ → lib/                                │
└────────────────────────┬────────────────────────────────────┘
                         │ Prisma ORM
┌────────────────────────▼────────────────────────────────────┐
│  SQLite  (backend/prisma/dev.db)                            │
│  8 таблиц                                                   │
└─────────────────────────────────────────────────────────────┘
```

Фронтенд и бэкенд — отдельные процессы. В production фронт собирается в `frontend/dist/`, бэкенд не раздаёт статику — предполагается отдельный статический сервер или reverse proxy.

---

## Структура бэкенда

```
backend/src/
├── index.ts              — точка входа: создаёт Express-приложение,
│                           регистрирует 7 роутеров, запускает сервер
├── routes/               — HTTP-обработчики, тонкий слой:
│   │                       валидация (Zod) → вызов сервиса → JSON-ответ
│   ├── dashboard.ts      — агрегированный дашборд (отдел + сотрудники)
│   ├── departments.ts    — CRUD отделов + история метрик
│   ├── employees.ts      — CRUD сотрудников + карточка + история
│   ├── tasks.ts          — CRUD задач; вычисляет period по deadline
│   ├── periods.ts        — список периодов, текущий, закрытие
│   ├── metrics.ts        — принудительный пересчёт всех метрик
│   └── metricDefinitions.ts — справочник определений метрик
│
├── services/             — бизнес-логика:
│   ├── metricsService.ts — расчёт 3 метрик + итогового балла;
│   │                       вызывается автоматически при любом
│   │                       изменении задачи (create/update/delete)
│   ├── historyService.ts — выборка N последних периодов для графиков;
│   │                       агрегация по отделу (с учётом иерархии)
│   ├── departmentService.ts — иерархические запросы: дерево, предки,
│   │                          все descendant-ID для агрегации
│   └── periodService.ts  — создание периода по дате (findOrCreate),
│                           получение текущего, закрытие
│
├── lib/
│   ├── metrics.ts        — чистые функции нормализации (0–100):
│   │                       normalizeDeadlineHitRatio,
│   │                       normalizeEstimateAccuracy,
│   │                       normalizeReworkRatio
│   └── prisma.ts         — singleton Prisma Client
│
├── seed.ts               — базовая структура: 1 отдел, 1 период,
│                           3 определения метрик, профили весов
├── seed-mock.ts          — 20 сотрудников × 30 задач с профилями
│                           (excellent/good/average/poor/unreliable)
└── scripts/              — утилиты разработки (см. DATA_MODEL.md)
```

---

## Структура фронтенда

```
frontend/src/
├── main.tsx              — React root, QueryClientProvider, BrowserRouter
├── App.tsx               — маршруты: Layout + 7 страниц
├── api/index.ts          — все axios-запросы к бэкенду;
│                           типы интерфейсов для всех ответов API
├── hooks/
│   └── usePeriod.ts      — логика переключения периодов:
│                           читает/пишет ?periodId= в URL,
│                           сохраняет ?nodeId= при смене периода
├── lib/
│   └── utils.ts          — getScoreStyle, METRIC_LABELS, цветовая логика
├── components/
│   ├── Layout.tsx        — оболочка: хедер + сайдбар (2 группы меню)
│   │                       + <Outlet> для страниц
│   ├── AddTaskModal.tsx   — модальное окно создания/редактирования задачи
│   ├── AddEmployeeModal.tsx — модальное окно сотрудника
│   ├── DepartmentChart.tsx — линейный график динамики отдела (Recharts)
│   ├── EmployeeChart.tsx  — мультилинейный график метрик сотрудника
│   ├── ScoreBadge.tsx     — цветной бейдж итогового балла
│   └── TrendBadge.tsx     — стрелка тренда (↑↓ дельта к прошлому периоду)
└── pages/
    ├── Dashboard.tsx     — главная: навигация по дереву отделов,
    │                       таблицы подотделов и сотрудников, график
    ├── EmployeeCard.tsx  — карточка: метрики, задачи, график за 6 мес.
    ├── Employees.tsx     — список сотрудников с CRUD
    ├── Tasks.tsx         — все задачи текущего периода с CRUD
    ├── Structure.tsx     — управление иерархией отделов
    ├── Methodology.tsx   — справочная страница (read-only)
    └── Periods.tsx       — справочная страница (read-only)
```

**Серверное состояние** управляется TanStack Query: каждый тип данных имеет `queryKey` (`['dashboard', nodeId, periodId]`, `['employee', id]` и т.д.). После мутации (create/update/delete) вызывается `qc.invalidateQueries(...)` — нужные запросы перезапрашиваются автоматически.

---

## Типичный путь данных: «пользователь создаёт задачу»

```
1. UI (AddTaskModal.tsx)
   └─ useMutation → tasksApi.create(employeeId, formData)
                         │
                         ▼
2. api/index.ts
   └─ POST /api/employees/:employeeId/tasks
      body: { title, deadline, closedAt, estimateHours, actualHours, returnsCount }
                         │
                         ▼
3. routes/tasks.ts  [POST /employees/:employeeId/tasks]
   ├─ Zod-валидация body
   ├─ findOrCreatePeriodForDate(deadline)  ← период вычисляется по дедлайну
   ├─ Проверка: period.isClosed → 403
   ├─ Вычисление isCompletedInTime = (closedAt <= deadline)
   ├─ prisma.task.create(...)
   └─ calculateAllMetricsForEmployee(employeeId, periodId)  ← пересчёт
                         │
                         ▼
4. services/metricsService.ts
   ├─ calcDeadlineHitRatio(...)   → upsert employee_metric_values
   ├─ calcEstimateAccuracy(...)   → upsert employee_metric_values
   ├─ calcReworkRatio(...)        → upsert employee_metric_values
   └─ calcPerformanceScore(...)   → upsert employee_performance_scores
      └─ findProfileDepartmentId() — поднимается по иерархии до
                                     ближайшего отдела с настроенными весами
                         │
                         ▼
5. routes/tasks.ts
   └─ res.status(201).json(formatTask(task))
                         │
                         ▼
6. UI (AddTaskModal.tsx)
   └─ onSuccess: qc.invalidateQueries(['employee', employeeId])
                              qc.invalidateQueries(['tasks'])
      → TanStack Query перезапрашивает данные → компонент ре-рендерится
```

---

## Архитектурные решения

### SQLite вместо PostgreSQL
**Решение:** SQLite через Prisma — единственный файл `dev.db`, нет зависимостей на сервер БД.  
**Причина:** прототипирование и локальная разработка без Docker-overhead.  
**Замечание о миграции:** Prisma поддерживает смену провайдера. Для перехода на PostgreSQL достаточно изменить `provider` в `schema.prisma`, создать новую миграцию и перенести данные. Схема содержит один `$queryRaw` (в `metricsService.ts`, обход иерархии), который потребует проверки совместимости синтаксиса SQL.

### Prisma как ORM
Автоматическая типизация из схемы, встроенные миграции (`prisma migrate dev`), `upsert` без дополнительного кода. Альтернатива (Drizzle, TypeORM) не рассматривалась.

### Recharts для графиков
Декларативный React-native подход, легковесный (входит в bundle). Используются только `LineChart` с `ResponsiveContainer`. Альтернативы (Chart.js, D3) сложнее интегрировать с React.

### TanStack Query для состояния
Серверное состояние отделено от UI-состояния: кэш запросов, автоматическая инвалидация, `isPending`-флаги из коробки. Redux/Zustand не нужны — глобального клиентского состояния нет.

### Заметка о shadcn/ui
В `package.json` и исходниках shadcn/ui **не используется** (несмотря на упоминание в задании). UI построен вручную на Tailwind CSS с кастомными компонентами.

---

## Технический долг

В коде явных комментариев `TODO` / `FIXME` / `HACK` не найдено. Реальные долги, выявленные при чтении кода:

| # | Проблема | Где | Последствие |
|---|---|---|---|
| 1 | **Модалки рендерятся inline** (не через React Portal) | все страницы | Были z-index-конфликты с sticky-хедером; частично решено повышением `z-[60]` и понижением хедера до `z-10` |
| 2 | **Один `$queryRaw`** для обхода иерархии отделов | `metricsService.ts:141` | SQLite-специфичный SQL; при смене БД нужна ревизия |
| 3 | **Период вычисляется из deadline задачи** | `routes/tasks.ts`, `periodService.ts` | Задача автоматически уходит в другой период при смене дедлайна; неочевидно для пользователя |
| 4 | **Нет аутентификации** | весь бэкенд | Все эндпоинты открыты без проверки прав |
| 5 | **`GET /tasks` всегда возвращает текущий период** | `routes/tasks.ts:86` | Нельзя просмотреть задачи прошлых периодов через страницу «Задачи» |
| 6 | **Пересчёт метрик синхронный** | `metricsService.ts` | При `recalculateAll` на больших данных — долгий HTTP-ответ; нет фоновой очереди |
| 7 | **Фронт не раздаётся бэком** | `index.ts` | Требуется ручная сборка и отдельный статический сервер для production |
