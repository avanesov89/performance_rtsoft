# Модель данных — Performance Tracker

БД: SQLite · ORM: Prisma · Файл: `backend/prisma/dev.db`  
Схема: `backend/prisma/schema.prisma`

---

## Диаграмма связей

```
Department ──────────────────────────────────────────────┐
  │ (self-ref: parentId)                                  │
  │◄──────────────────────────────────────────────────┐  │
  │                                                   │  │
  ├──< Employee >──< Task >──> ReportingPeriod        │  │
  │       │                                           │  │
  │       ├──< EmployeeMetricValue >──> MetricDef ────│──│──< DepartmentMetricProfile
  │       │                                           │  │
  │       └──< EmployeePerformanceScore >─────────────┘  │
  │                  │                                   │
  │                  └──> Department (at_calculation) ───┘
  │
  └──< DepartmentMetricProfile >──> MetricDefinition
```

Стрелки: `>` = FK (многие к одному), `<` = обратная сторона (один ко многим).

---

## Таблицы

### `departments`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `name` | String | Название отдела |
| `parent_id` | String? (FK → departments.id) | Родительский отдел; NULL = корневой |
| `level` | Int (default 0) | Глубина в иерархии: 0 = корень, 1 = подотдел и т.д. |
| `created_at` | DateTime | Автоматически при создании |

**Индексы:** `parent_id`, `level`  
**Связи:** самоссылающаяся через `parent`/`children`; ← `Employee[]`; ← `DepartmentMetricProfile[]`; ← `EmployeePerformanceScore[]`

---

### `employees`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `department_id` | String (FK → departments.id) | Текущий отдел сотрудника |
| `full_name` | String | ФИО |
| `position` | String? | Должность |
| `status` | String (default "active") | Статус: `active` / `inactive` |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически обновляется |

**Связи:** → `Department`; ← `Task[]`; ← `EmployeeMetricValue[]`; ← `EmployeePerformanceScore[]`

---

### `reporting_periods`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `period_type` | String | Тип: всегда `"month"` в текущей реализации |
| `period_start` | DateTime | Первый день месяца 00:00:00 UTC |
| `period_end` | DateTime | Последний день месяца 23:59:59 UTC |
| `label` | String | Читаемое имя: "Октябрь 2025" |
| `is_closed` | Boolean (default false) | Закрытый период: задачи нельзя редактировать |
| `created_at` | DateTime | Автоматически |

**Связи:** ← `Task[]`; ← `EmployeeMetricValue[]`; ← `EmployeePerformanceScore[]`

---

### `tasks`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `employee_id` | String (FK → employees.id, onDelete: Cascade) | Исполнитель |
| `reporting_period_id` | String (FK → reporting_periods.id) | Период задачи |
| `title` | String | Название задачи |
| `deadline` | DateTime | Дедлайн |
| `closed_at` | DateTime? | Дата фактического закрытия; NULL = не закрыта |
| `is_completed_in_time` | Boolean (default false) | Вычисляется: `closed_at <= deadline` |
| `estimate_hours` | Float? | Плановые трудозатраты (часы) |
| `actual_hours` | Float? | Фактические трудозатраты (часы) |
| `returns_count` | Int (default 0) | Количество возвратов в работу |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически |

**Связи:** → `Employee` (Cascade Delete); → `ReportingPeriod`

---

### `metric_definitions`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `code` | String (unique) | Системный код: `estimate_accuracy`, `rework_ratio`, `deadline_hit_ratio` |
| `name` | String | Человекочитаемое название |
| `description` | String? | Описание метрики |
| `value_type` | String | Тип значения: `"number"` или `"percent"` |
| `direction` | String | Логика нормализации: `higher_is_better`, `lower_is_better`, `closer_to_target` |
| `target_value` | Float? | Целевое значение (для `closer_to_target`) |
| `is_active` | Boolean (default true) | Неактивные метрики не участвуют в расчёте |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически |

**Индексы:** `code` (unique)  
**Связи:** ← `DepartmentMetricProfile[]`; ← `EmployeeMetricValue[]`

---

### `department_metric_profiles`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `department_id` | String (FK → departments.id) | Отдел, для которого настроен профиль |
| `metric_definition_id` | String (FK → metric_definitions.id) | Метрика |
| `weight` | Float | Вес метрики в итоговом балле (сумма весов необязательно = 100) |
| `sort_order` | Int? | Порядок отображения |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически |

**Уникальный индекс:** `(department_id, metric_definition_id)` — одна метрика = один вес на отдел  
**Связи:** → `Department`; → `MetricDefinition`

---

### `employee_metric_values`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `employee_id` | String (FK → employees.id, Cascade) | Сотрудник |
| `reporting_period_id` | String (FK → reporting_periods.id) | Период |
| `metric_definition_id` | String (FK → metric_definitions.id) | Метрика |
| `raw_value` | Float? | Сырое значение: ratio для дедлайнов, avg для остальных |
| `normalized_value` | Float? | Нормализованное значение 0–100 |
| `data_points_count` | Int? | Количество задач, участвовавших в расчёте |
| `data_points_passed` | Int? | Количество задач, прошедших критерий (только для deadline_hit_ratio) |
| `is_reliable` | Boolean (default false) | true если data_points_count >= 3 |
| `calculated_at` | DateTime? | Момент последнего пересчёта |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически |

**Уникальный индекс:** `(employee_id, reporting_period_id, metric_definition_id)` — одно значение метрики на сотрудника × период × метрика  
**Связи:** → `Employee` (Cascade); → `ReportingPeriod`; → `MetricDefinition`

---

### `employee_performance_scores`

| Поле | Тип Prisma | Описание |
|---|---|---|
| `id` | String (PK) | UUID v4 |
| `employee_id` | String (FK → employees.id, Cascade) | Сотрудник |
| `reporting_period_id` | String (FK → reporting_periods.id) | Период |
| `department_id_at_calculation` | String (FK → departments.id) | Отдел сотрудника на момент расчёта |
| `total_score` | Float? | Итоговый балл 0–100; NULL если нет надёжных метрик |
| `metrics_count_total` | Int | Всего метрик в профиле отдела |
| `metrics_count_filled` | Int | Метрик с надёжным значением |
| `coverage_ratio` | Float | filled/total × 100 |
| `is_reliable` | Boolean | true если coverage_ratio >= 60% |
| `calculated_at` | DateTime | Момент расчёта |
| `created_at` | DateTime | Автоматически |
| `updated_at` | DateTime | Автоматически |

**Уникальный индекс:** `(employee_id, reporting_period_id)` — один итоговый балл на сотрудника × период  
**Связи:** → `Employee` (Cascade); → `ReportingPeriod`; → `Department`

---

## Особенности модели

### Почему `reporting_period_id` в задаче определяется по `deadline`

Период задачи вычисляется не при создании вручную, а автоматически через `findOrCreatePeriodForDate(deadline)` в `periodService.ts`. Логика: задача «принадлежит» тому месяцу, к которому относится её дедлайн. Если дедлайн меняется — задача автоматически переходит в другой период, и метрики пересчитываются для обоих.

**Последствие:** это неочевидно — пользователь меняет дедлайн, а задача «исчезает» из одного периода и появляется в другом.

### Почему `department_id_at_calculation` в `employee_performance_scores`

Сотрудника можно перевести в другой отдел (изменить `employee.department_id`). Исторические баллы должны оставаться привязанными к отделу, в котором сотрудник находился в момент расчёта — иначе история ломается при переводе. Поле `department_id_at_calculation` решает эту проблему: снимок отдела на момент расчёта.

### Почему веса профиля берутся у предка

Функция `findProfileDepartmentId()` в `metricsService.ts` поднимается по иерархии вверх (от отдела сотрудника к корню) и находит первый отдел, у которого настроены веса метрик (`department_metric_profiles`). Это позволяет задать единый профиль на корневом отделе и не дублировать его для каждого подотдела.

### Уникальные индексы

| Индекс | Причина |
|---|---|
| `metric_definitions.code` | Метрики идентифицируются по коду (`estimate_accuracy` и т.д.), не по UUID — для гибкости в сидерах и миграциях |
| `(department_id, metric_definition_id)` в профилях | Запрещает задать одну метрику дважды с разным весом для одного отдела |
| `(employee_id, reporting_period_id, metric_definition_id)` в значениях | Гарантирует одно значение метрики на сотрудника × период × метрика; позволяет использовать `upsert` без проверки существования |
| `(employee_id, reporting_period_id)` в баллах | Один итоговый балл на сотрудника × период |

---

## Что хранится, что вычисляется

| Поле / данные | Хранится? | Вычисляется когда |
|---|---|---|
| `task.is_completed_in_time` | ✅ хранится | При create/update задачи: `closedAt <= deadline` |
| `task.reporting_period_id` | ✅ хранится | При create/update: из `deadline` через `findOrCreatePeriodForDate` |
| `employee_metric_values.*` | ✅ хранится | При любом изменении задачи через `calculateAllMetricsForEmployee` |
| `employee_performance_scores.*` | ✅ хранится | Там же, после расчёта трёх метрик |
| `department.level` | ✅ хранится | При создании/обновлении отдела — выставляется явно |
| `period.isCurrent` | ❌ не хранится | Вычисляется в `getAllPeriods()`: `periodStart <= now <= periodEnd` |
| Средний балл отдела (дашборд) | ❌ не хранится | Агрегируется в `getDepartmentHistory()` / `dashboardApi` на лету |
| Тренд (дельта к прошлому периоду) | ❌ не хранится | Вычисляется в `getEmployeeTrend()` / `historyService.ts` |
| Хлебные крошки (breadcrumbs) | ❌ не хранится | Обходит дерево предков в `departmentService.ts` |

---

## Как обновлять схему (процесс миграций)

```bash
# 1. Отредактировать backend/prisma/schema.prisma

# 2. Создать и применить миграцию (dev-режим)
cd backend
npx prisma migrate dev --name <название_изменения>
# Prisma сравнит схему с текущим состоянием БД и создаст SQL-файл в migrations/

# 3. Сгенерировать обновлённый Prisma Client
npx prisma generate
# (или npm run db:generate)

# 4. Если нужна миграция данных — создать скрипт в src/scripts/
#    и запустить вручную после миграции схемы
npx ts-node src/scripts/migrate_vX_to_vY.ts
```

### История миграций

| Файл | Версия | Изменения |
|---|---|---|
| `20260502084326_init` | v0.1 | Начальная схема: departments, employees, tasks, reporting_periods |
| `20260502181939_v0_2_add_metrics` | v0.2 | Добавлены metric_definitions, department_metric_profiles, employee_metric_values, employee_performance_scores |
| `20260503075257_v031_add_is_closed` | v0.3.1 | Поле `is_closed` в reporting_periods |
| `20260503163430_v033_hierarchy` | v0.3.3 | Поля `parent_id` и `level` в departments |

**Замечание:** при смене провайдера с SQLite на PostgreSQL потребуется пересоздать все миграции (`prisma migrate dev --create-only`) и проверить единственный `$queryRaw` в `metricsService.ts:141`, который использует SQLite-специфичный синтаксис.
