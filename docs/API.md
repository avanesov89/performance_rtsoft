# REST API — Performance Tracker

## Общие соглашения

**Базовый URL:** `http://localhost:3001`  
**Префикс всех маршрутов:** `/api/`  
**Формат ID:** UUID v4 (`"3f2504e0-4f89-11d3-9a0c-0305e82c3301"`)  
**Формат дат:** ISO 8601 date-only — `"YYYY-MM-DD"` (не datetime)  
**Content-Type:** `application/json` для запросов с телом  

### Коды ошибок

| HTTP-код | Когда возникает |
|---|---|
| `400 Bad Request` | Ошибка валидации Zod, нарушение бизнес-правила (напр. цикл в иерархии) |
| `403 Forbidden` | Попытка изменить задачу в закрытом периоде |
| `404 Not Found` | Объект с указанным ID не существует |
| `500 Internal Server Error` | Необработанная ошибка на сервере |

Тело ошибки всегда: `{ "error": "Текст ошибки" }` (или массив Zod-ошибок для 400).

---

## Dashboard

### `GET /api/dashboard`

Возвращает агрегированные данные для выбранного узла дерева: сводку по периоду, список подотделов, список прямых сотрудников, хлебные крошки и тренды.

**Query-параметры:**

| Параметр | Тип | Описание |
|---|---|---|
| `nodeId` | string? | UUID отдела. Если не передан — корневой контекст (вся компания) |
| `periodId` | string? | UUID периода. Если не передан — текущий период |

**Ответ:**

```json
{
  "context": {
    "nodeId": "425ecc39-61bf-4324-b363-c6689f7cda71",
    "name": "QA",
    "breadcrumbs": [
      { "id": null, "name": "Компания" },
      { "id": "a1b2c3d4-...", "name": "Разработка" },
      { "id": "425ecc39-...", "name": "QA" }
    ]
  },
  "summary": {
    "totalScore": 72.4,
    "totalEmployees": 5,
    "reliableEmployees": 4,
    "metrics": {
      "estimate_accuracy": 68.0,
      "rework_ratio": 80.0,
      "deadline_hit_ratio": 75.0
    },
    "trend": {
      "totalScore": 3,
      "metrics": {
        "estimate_accuracy": 5,
        "rework_ratio": -2,
        "deadline_hit_ratio": null
      }
    }
  },
  "subDepartments": [
    {
      "id": "b1c2d3e4-...",
      "name": "Автотесты",
      "level": 2,
      "totalScore": 65.0,
      "totalEmployees": 2,
      "reliableEmployees": 2,
      "metrics": { "estimate_accuracy": 60.0, "rework_ratio": 75.0, "deadline_hit_ratio": 60.0 },
      "trend": { "totalScore": -1 }
    }
  ],
  "directEmployees": [
    {
      "id": "e1f2a3b4-...",
      "fullName": "Иванов Иван Иванович",
      "position": "QA Engineer",
      "departmentId": "425ecc39-...",
      "totalScore": 78.5,
      "coverageRatio": 100.0,
      "metrics": {
        "estimate_accuracy": { "rawValue": 1.05, "normalizedValue": 100, "dataPointsCount": 7, "dataPointsPassed": null, "isReliable": true },
        "rework_ratio":       { "rawValue": 0.28, "normalizedValue": 90,  "dataPointsCount": 7, "dataPointsPassed": null, "isReliable": true },
        "deadline_hit_ratio": { "rawValue": 0.857, "normalizedValue": 75, "dataPointsCount": 7, "dataPointsPassed": 6,   "isReliable": true }
      },
      "trend": { "totalScore": 4, "metrics": { "estimate_accuracy": 10, "rework_ratio": 0, "deadline_hit_ratio": null } }
    }
  ]
}
```

**Замечания:**
- `trend` равен `null` если нет предыдущего периода.
- Значение тренда для конкретной метрики равно `null` если хотя бы одно из двух значений (текущее или предыдущее) ненадёжно.
- В корневом контексте (`nodeId` не передан) `directEmployees` всегда пустой массив.
- `subDepartments` отсортированы по `totalScore` по убыванию; отделы без надёжного балла — в конце.

**Ошибки:** `500`

---

## Departments

### `GET /api/departments/tree`

Плоский список всех отделов с количеством прямых сотрудников и дочерних отделов. Используется для построения дерева на фронтенде.

**Ответ:**

```json
{
  "nodes": [
    { "id": "a1b2c3d4-...", "name": "Разработка", "parentId": null, "level": 0, "employeesCount": 0, "childrenCount": 3 },
    { "id": "425ecc39-...", "name": "QA",           "parentId": "a1b2c3d4-...", "level": 1, "employeesCount": 5, "childrenCount": 1 }
  ]
}
```

**Ошибки:** `500`

---

### `GET /api/departments`

Список отделов, опционально фильтрованный по родителю.

**Query-параметры:**

| Параметр | Тип | Описание |
|---|---|---|
| `parentId` | string? | UUID родительского отдела. Передайте `"null"` (строкой) для корневых отделов |

**Ответ:** массив объектов той же структуры, что узлы в `/tree`, но без обёртки `{ nodes: [...] }`.

```json
[
  { "id": "425ecc39-...", "name": "QA", "parentId": "a1b2c3d4-...", "level": 1, "employeesCount": 5, "childrenCount": 1 }
]
```

**Ошибки:** `500`

---

### `POST /api/departments`

Создаёт новый отдел.

**Тело запроса:**

```json
{
  "name": "Backend",
  "parentId": "a1b2c3d4-..."
}
```

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `name` | string | ✅ | Название отдела (минимум 1 символ) |
| `parentId` | string \| null | — | UUID родителя; `null` или отсутствие — корневой отдел |

**Ответ (201):**

```json
{ "id": "new-uuid-...", "name": "Backend", "parentId": "a1b2c3d4-...", "level": 1 }
```

**Ошибки:** `400` (невалидное тело), `500`

---

### `PUT /api/departments/:id`

Обновляет название и/или родительский отдел. При смене `parentId` автоматически пересчитывает `level` у отдела и всех его потомков.

**Тело запроса (все поля опциональны):**

```json
{
  "name": "QA & Testing",
  "parentId": "другой-uuid-..."
}
```

**Ответ:** обновлённый объект отдела (та же структура, что `POST`).

**Ошибки:**
- `400` — попытка сделать отдел дочерним по отношению к его собственному потомку (цикл в иерархии)
- `404` — отдел не найден
- `500`

---

### `DELETE /api/departments/:id`

Удаляет отдел.

**Ответ:** `204 No Content`

**Ошибки:**
- `400` — у отдела есть активные сотрудники или дочерние подотделы
- `500`

---

### `GET /api/departments/:id/history`

История метрик отдела за N последних периодов. Поддерживает специальный ID `"root"` — возвращает агрегат по всей компании.

**Path-параметр:** `id` — UUID отдела или строка `"root"`

**Query-параметры:**

| Параметр | Тип | По умолчанию | Описание |
|---|---|---|---|
| `endPeriodId` | string? | — | UUID периода, от которого считать назад. Если не передан — от последнего |
| `periods` | number? | `6` | Количество периодов |

**Ответ:**

```json
{
  "departmentId": "425ecc39-...",
  "periods": [
    { "periodId": "per-oct-...", "periodLabel": "Октябрь 2025", "totalScore": 68.0, "metrics": { "estimate_accuracy": 65.0, "rework_ratio": 75.0, "deadline_hit_ratio": 60.0 } },
    { "periodId": "per-nov-...", "periodLabel": "Ноябрь 2025",  "totalScore": 71.2, "metrics": { "estimate_accuracy": 70.0, "rework_ratio": 78.0, "deadline_hit_ratio": null } }
  ]
}
```

Значение метрики `null` — нет надёжных данных за этот период.

**Ошибки:** `404` (если ID не `"root"` и отдел не найден), `500`

---

## Employees

### `GET /api/employees`

Список всех активных сотрудников с метриками и итоговым баллом за период.

**Query-параметры:**

| Параметр | Тип | Описание |
|---|---|---|
| `periodId` | string? | UUID периода. Если не передан — текущий |

**Ответ:**

```json
[
  {
    "id": "e1f2a3b4-...",
    "fullName": "Иванов Иван Иванович",
    "position": "QA Engineer",
    "departmentId": "425ecc39-...",
    "periodId": "per-may-...",
    "metrics": {
      "estimate_accuracy": { "rawValue": 1.05, "normalizedValue": 100, "dataPointsCount": 7, "dataPointsPassed": null, "isReliable": true },
      "rework_ratio":       { "rawValue": 0.28, "normalizedValue": 90,  "dataPointsCount": 7, "dataPointsPassed": null, "isReliable": true },
      "deadline_hit_ratio": { "rawValue": 0.857,"normalizedValue": 75,  "dataPointsCount": 7, "dataPointsPassed": 6,   "isReliable": true }
    },
    "score": {
      "totalScore": 92.5,
      "metricsCountTotal": 3,
      "metricsCountFilled": 3,
      "coverageRatio": 100.0,
      "isReliable": true
    },
    "trend": {
      "totalScore": 4,
      "metrics": { "estimate_accuracy": 10, "rework_ratio": 0, "deadline_hit_ratio": null }
    }
  }
]
```

`score` равен `null` если нет записи в `employee_performance_scores`.  
`trend` равен `null` если нет предыдущего периода.

**Ошибки:** `500`

---

### `GET /api/employees/:id`

Карточка конкретного сотрудника: метрики, балл, тренд и список задач за период.

**Query-параметры:**

| Параметр | Тип | Описание |
|---|---|---|
| `periodId` | string? | UUID периода. Если не передан — текущий |

**Ответ:** та же структура, что элемент массива в `GET /api/employees`, плюс поле `tasks`:

```json
{
  "id": "e1f2a3b4-...",
  "fullName": "Иванов Иван Иванович",
  "position": "QA Engineer",
  "departmentId": "425ecc39-...",
  "periodId": "per-may-...",
  "metrics": { "...": "..." },
  "score": { "...": "..." },
  "trend": { "...": "..." },
  "tasks": [
    {
      "id": "task-uuid-...",
      "title": "Написать тест-кейсы для модуля оплаты",
      "deadline": "2026-05-15",
      "closedAt": "2026-05-14",
      "isCompletedInTime": true,
      "estimateHours": 8.0,
      "actualHours": 7.5,
      "returnsCount": 0
    }
  ]
}
```

**Ошибки:** `404`, `500`

---

### `GET /api/employees/:id/history`

История метрик конкретного сотрудника за N периодов.

**Query-параметры:** аналогичны `/api/departments/:id/history`

**Ответ:**

```json
{
  "employeeId": "e1f2a3b4-...",
  "periods": [
    {
      "periodId": "per-oct-...",
      "periodLabel": "Октябрь 2025",
      "totalScore": 78.0,
      "metrics": { "estimate_accuracy": 85.0, "rework_ratio": 90.0, "deadline_hit_ratio": 60.0 }
    }
  ]
}
```

**Ошибки:** `404`, `500`

---

### `POST /api/employees`

Создаёт нового сотрудника. После создания сразу запускает расчёт метрик для текущего периода.

**Тело запроса:**

```json
{
  "fullName": "Петров Пётр Петрович",
  "position": "Frontend Developer",
  "departmentId": "a1b2c3d4-..."
}
```

| Поле | Тип | Обязательно |
|---|---|---|
| `fullName` | string | ✅ |
| `position` | string | — |
| `departmentId` | string | ✅ |

**Ответ (201):** полный объект сотрудника из Prisma (включает `created_at`, `updated_at`, `status`).

**Ошибки:** `400`, `500`

---

### `PUT /api/employees/:id`

Обновляет данные сотрудника (все поля опциональны, семантика `PATCH`).

**Тело запроса:**

```json
{
  "fullName": "Петров П.П.",
  "departmentId": "другой-отдел-uuid"
}
```

**Ответ:** обновлённый объект сотрудника из Prisma.

**Ошибки:** `400`, `500`

---

### `DELETE /api/employees/:id`

Удаляет сотрудника. Каскадно удаляет все связанные задачи, метрики и баллы (`onDelete: Cascade` в схеме).

**Ответ:** `204 No Content`

**Ошибки:** `500`

---

## Tasks

### `GET /api/employees/:employeeId/tasks`

Задачи конкретного сотрудника за **текущий** период (переключение периода не поддерживается).

**Ответ:**

```json
[
  {
    "id": "task-uuid-...",
    "title": "Написать тест-кейсы",
    "deadline": "2026-05-15",
    "closedAt": "2026-05-14",
    "isCompletedInTime": true,
    "estimateHours": 8.0,
    "actualHours": 7.5,
    "returnsCount": 0,
    "employee": null
  }
]
```

**Ошибки:** `500`

---

### `POST /api/employees/:employeeId/tasks`

Создаёт задачу для сотрудника. Период задачи определяется автоматически по `deadline`. После создания пересчитывает все метрики сотрудника за этот период.

**Тело запроса:**

```json
{
  "title": "Написать тест-кейсы",
  "deadline": "2026-05-15",
  "closedAt": "2026-05-14",
  "estimateHours": 8.0,
  "actualHours": 7.5,
  "returnsCount": 0
}
```

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `title` | string | ✅ | Название задачи |
| `deadline` | string | ✅ | Дедлайн в формате `YYYY-MM-DD` |
| `closedAt` | string \| null | — | Дата фактического закрытия; `null` = задача открыта |
| `estimateHours` | number | — | Плановые часы (> 0) |
| `actualHours` | number | — | Фактические часы (≥ 0) |
| `returnsCount` | integer | — | Количество возвратов (≥ 0, по умолчанию 0) |

**Ответ (201):** объект задачи той же структуры, что в `GET`.

**Ошибки:**
- `400` — невалидные данные
- `403` — период задачи (по `deadline`) закрыт
- `500`

---

### `GET /api/tasks`

Все задачи **текущего** периода по всем сотрудникам. Включает краткую информацию о сотруднике.

**Ответ:**

```json
[
  {
    "id": "task-uuid-...",
    "title": "Написать тест-кейсы",
    "deadline": "2026-05-15",
    "closedAt": null,
    "isCompletedInTime": false,
    "estimateHours": 8.0,
    "actualHours": null,
    "returnsCount": 0,
    "employee": { "id": "e1f2a3b4-...", "fullName": "Иванов Иван Иванович" }
  }
]
```

**Замечание (технический долг):** нет поддержки query-параметра `periodId` — всегда возвращается текущий период.

**Ошибки:** `500`

---

### `PUT /api/tasks/:id`

Обновляет задачу. Если `deadline` изменился — задача автоматически переносится в новый период, метрики пересчитываются для обоих периодов.

**Тело запроса:** все поля те же, что в `POST`, все опциональны.

```json
{
  "closedAt": "2026-05-20",
  "actualHours": 10.0
}
```

**Ответ:** обновлённый объект задачи.

**Ошибки:**
- `400` — невалидные данные
- `403` — текущий или целевой период задачи закрыт
- `404` — задача не найдена
- `500`

---

### `DELETE /api/tasks/:id`

Удаляет задачу. После удаления пересчитывает метрики сотрудника за период задачи.

**Ответ:** `204 No Content`

**Ошибки:**
- `403` — период задачи закрыт
- `500`

---

## Periods

### `GET /api/periods/current`

Возвращает текущий период (создаёт его, если не существует).

**Ответ:**

```json
{
  "id": "per-may-2026-...",
  "label": "Май 2026",
  "periodStart": "2026-05-01",
  "periodEnd": "2026-05-31",
  "isClosed": false,
  "isCurrent": true
}
```

**Ошибки:** `500`

---

### `GET /api/periods`

Список всех периодов, отсортированных от новых к старым.

**Ответ:** массив объектов той же структуры, что в `GET /current`.

```json
[
  { "id": "per-may-...", "label": "Май 2026",     "periodStart": "2026-05-01", "periodEnd": "2026-05-31", "isClosed": false, "isCurrent": true  },
  { "id": "per-apr-...", "label": "Апрель 2026",  "periodStart": "2026-04-01", "periodEnd": "2026-04-30", "isClosed": true,  "isCurrent": false }
]
```

**Ошибки:** `500`

---

### `POST /api/periods/:id/close`

Закрывает период: запускает `recalculateAll` для всех активных сотрудников, затем устанавливает `isClosed = true`.

**Условия закрытия:** `periodEnd` должен быть в прошлом; период не должен быть уже закрыт.

**Ответ:** обновлённый объект периода (та же структура).

**Ошибки:**
- `400` — период ещё не завершился (`periodEnd >= now`) или уже закрыт
- `404` — период не найден
- `500`

---

## Metrics

### `POST /api/metrics/recalculate`

Принудительно пересчитывает метрики всех активных сотрудников за указанный период. Операция синхронная; на больших данных может занять несколько секунд.

**Query-параметры:**

| Параметр | Тип | Описание |
|---|---|---|
| `periodId` | string? | UUID периода. Если не передан — текущий |

**Ответ:**

```json
{ "recalculated": 20 }
```

`recalculated` — количество сотрудников, для которых выполнен пересчёт.

**Ошибки:**
- `400` — период закрыт
- `404` — период не найден
- `500`

---

## Metric Definitions

### `GET /api/metric-definitions`

Возвращает список определений метрик с весами профиля.

**⚠️ Важная особенность реализации:** запрос возвращает не все определения метрик из таблицы `metric_definitions`, а профиль (`department_metric_profiles`) **первого отдела** в базе данных (по `findFirst()`). Если первый отдел не имеет настроенного профиля — ответ будет пустым массивом. На практике это отдел с минимальным `created_at`.

**Ответ:**

```json
[
  {
    "id": "def-uuid-ea-...",
    "code": "estimate_accuracy",
    "name": "Точность оценки времени",
    "description": "Насколько точно сотрудник оценивает время на задачи",
    "weight": 40,
    "sortOrder": 1
  },
  {
    "id": "def-uuid-rr-...",
    "code": "rework_ratio",
    "name": "Среднее число возвратов",
    "description": "Сколько раз в среднем задача возвращалась в работу",
    "weight": 35,
    "sortOrder": 2
  },
  {
    "id": "def-uuid-dhr-...",
    "code": "deadline_hit_ratio",
    "name": "Доля задач в срок",
    "description": "Какая доля задач закрыта до дедлайна",
    "weight": 25,
    "sortOrder": 3
  }
]
```

**Ошибки:** `500`

---

## Сводная таблица эндпоинтов

| Метод | Путь | Назначение |
|---|---|---|
| `GET` | `/api/dashboard` | Агрегированный дашборд для узла дерева |
| `GET` | `/api/departments/tree` | Плоский список всех отделов с метаданными |
| `GET` | `/api/departments` | Список отделов (с фильтром по parentId) |
| `POST` | `/api/departments` | Создать отдел |
| `PUT` | `/api/departments/:id` | Обновить отдел (название/родитель) |
| `DELETE` | `/api/departments/:id` | Удалить отдел |
| `GET` | `/api/departments/:id/history` | История метрик отдела за N периодов |
| `GET` | `/api/employees` | Список активных сотрудников с метриками |
| `GET` | `/api/employees/:id` | Карточка сотрудника с задачами |
| `GET` | `/api/employees/:id/history` | История метрик сотрудника за N периодов |
| `POST` | `/api/employees` | Создать сотрудника |
| `PUT` | `/api/employees/:id` | Обновить сотрудника |
| `DELETE` | `/api/employees/:id` | Удалить сотрудника (каскад) |
| `GET` | `/api/employees/:employeeId/tasks` | Задачи сотрудника за текущий период |
| `POST` | `/api/employees/:employeeId/tasks` | Создать задачу для сотрудника |
| `GET` | `/api/tasks` | Все задачи текущего периода |
| `PUT` | `/api/tasks/:id` | Обновить задачу |
| `DELETE` | `/api/tasks/:id` | Удалить задачу |
| `GET` | `/api/periods/current` | Текущий период |
| `GET` | `/api/periods` | Список всех периодов |
| `POST` | `/api/periods/:id/close` | Закрыть период |
| `POST` | `/api/metrics/recalculate` | Пересчитать метрики за период |
| `GET` | `/api/metric-definitions` | Определения метрик с весами профиля |
