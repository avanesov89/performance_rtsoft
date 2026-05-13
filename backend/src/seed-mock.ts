import { v4 as uuidv4 } from 'uuid'
import prisma from './lib/prisma'
import { calculateAllMetricsForEmployee } from './services/metricsService'

const DEVELOPERS = [
  { fullName: 'Алексей Морозов', position: 'Senior Developer' },
  { fullName: 'Дмитрий Козлов', position: 'Middle Developer' },
  { fullName: 'Иван Соколов', position: 'Junior Developer' },
  { fullName: 'Михаил Новиков', position: 'Senior Developer' },
  { fullName: 'Андрей Попов', position: 'Middle Developer' },
  { fullName: 'Сергей Лебедев', position: 'Lead Developer' },
  { fullName: 'Николай Егоров', position: 'Junior Developer' },
  { fullName: 'Артём Волков', position: 'Middle Developer' },
]

const DESIGNERS = [
  { fullName: 'Елена Смирнова', position: 'Senior UI/UX Designer' },
  { fullName: 'Ольга Кузнецова', position: 'Middle UI Designer' },
  { fullName: 'Анна Петрова', position: 'Junior UX Designer' },
  { fullName: 'Мария Фёдорова', position: 'Middle UI/UX Designer' },
  { fullName: 'Виктория Орлова', position: 'Senior Product Designer' },
  { fullName: 'Татьяна Захарова', position: 'Junior UI Designer' },
]

const TESTERS = [
  { fullName: 'Павел Тихонов', position: 'Senior QA Engineer' },
  { fullName: 'Роман Кириллов', position: 'Middle QA Engineer' },
  { fullName: 'Кирилл Макаров', position: 'Junior QA Engineer' },
  { fullName: 'Денис Борисов', position: 'QA Automation Engineer' },
]

const MANAGERS = [
  { fullName: 'Владимир Семёнов', position: 'Team Lead' },
  { fullName: 'Юлия Николаева', position: 'Project Manager' },
]

const ALL_EMPLOYEES = [...DEVELOPERS, ...DESIGNERS, ...TESTERS, ...MANAGERS]

const DEV_TASKS = [
  'Рефакторинг модуля авторизации',
  'Реализация REST API для профилей',
  'Оптимизация SQL-запросов в дашборде',
  'Миграция на TypeScript 5.x',
  'Покрытие unit-тестами сервиса уведомлений',
  'Интеграция с платёжным шлюзом',
  'Разработка WebSocket-сервера',
  'Устранение утечки памяти в воркере',
  'Реализация кэширования через Redis',
  'Документирование API в Swagger',
  'Настройка CI/CD пайплайна',
  'Разработка SDK для внешних партнёров',
  'Перевод монолита на микросервисы',
  'Реализация системы ролей и прав',
  'Интеграция с внешним сервисом аналитики',
  'Покрытие e2e тестами критических флоу',
  'Оптимизация bundle size фронтенда',
  'Реализация офлайн-режима в мобильном',
  'Настройка мониторинга в Grafana',
  'Разработка экспорта отчётов в Excel',
  'Реализация поиска по Elasticsearch',
  'Рефакторинг компонентов авторизации',
  'Добавление поддержки OAuth 2.0',
  'Разработка GraphQL-схемы',
  'Оптимизация Cold Start Lambda-функций',
  'Реализация двухфакторной аутентификации',
  'Интеграция с S3 для хранения файлов',
  'Написание нагрузочных тестов',
  'Рефакторинг конфигурации окружений',
  'Реализация очереди задач через Bull',
]

const DESIGN_TASKS = [
  'Редизайн главной страницы',
  'Разработка дизайн-системы компонентов',
  'Прототип мобильного приложения',
  'Ребрендинг логотипа и фирменного стиля',
  'UX-исследование онбординга',
  'Дизайн экранов настроек профиля',
  'Создание иллюстраций для лендинга',
  'Аудит доступности интерфейса (WCAG)',
  'Дизайн email-рассылки',
  'Карта пользовательского пути (CJM)',
  'Разработка иконок для продукта',
  'A/B тест кнопки CTA',
  'Дизайн пустых состояний',
  'Прототип тёмной темы',
  'Исследование конкурентов',
  'Дизайн нотификаций и тостов',
  'Редизайн формы регистрации',
  'Разработка адаптивной версии',
  'Создание анимаций для сплэш-скрина',
  'Дизайн дашборда аналитики',
  'Обновление типографики',
  'Дизайн платёжных экранов',
  'Прототип виджета чата',
  'Дизайн карточек товаров',
  'Создание гайдлайна по редактированию',
  'Исправление UI-багов из Jira',
  'Дизайн фильтров и сортировки',
  'Обновление компонентов в Figma',
  'Разработка motion-guidelines',
  'Дизайн экрана ошибки 404',
]

const QA_TASKS = [
  'Тест-план для релиза 2.4',
  'Регрессионное тестирование авторизации',
  'Автотест формы регистрации',
  'Тестирование API-эндпоинтов',
  'Нагрузочное тестирование /search',
  'Проверка кросс-браузерности',
  'Тестирование мобильной версии iOS',
  'Тестирование мобильной версии Android',
  'Написание тест-кейсов для оплаты',
  'Тестирование интеграции с CRM',
  'Проверка доступности (a11y)',
  'Баг-репорт по результатам спринта',
  'Тестирование push-уведомлений',
  'Тест пользовательских сценариев',
  'Автотест корзины и оформления заказа',
  'Смоук-тест после деплоя',
  'Тестирование экспорта данных',
  'Проверка логики ролей и прав',
  'Тестирование SSO-входа',
  'Тест миграции данных',
  'Тестирование WebSocket-соединений',
  'Проверка валидации форм',
  'Тестирование offline-режима',
  'Проверка работы кэширования',
  'Тест сценария восстановления пароля',
  'Автотест профиля пользователя',
  'Проверка работы с большими файлами',
  'Тестирование GraphQL-запросов',
  'Баг-репорт по дизайн-ревью',
  'Тестирование многоязычности',
]

const MANAGER_TASKS = [
  'Планирование спринта 42',
  'Ретроспектива Q1',
  'Собеседование кандидата на Middle Dev',
  'Декомпозиция эпика «Личный кабинет»',
  'Синхронизация с заказчиком',
  'Подготовка роадмапа на Q2',
  'Ревью архитектурного решения',
  'Написание технического задания',
  'Онбординг нового сотрудника',
  'Демо для стейкхолдеров',
  'Оценка задач бэклога',
  'Митинг с командой дизайна',
  'Написание постмортема инцидента',
  'Квартальный перформанс-ревью',
  'Подготовка статус-репорта',
  'Обновление документации проекта',
  'Согласование бюджета на инфраструктуру',
  'Ревью pull request команды',
  'Проведение воркшопа по Agile',
  'Составление OKR на следующий квартал',
  'Анализ метрик продукта',
  'Переговоры с вендором',
  'Техдолг: аудит зависимостей',
  'Подготовка к код-ревью',
  'Проведение 1-on-1 с командой',
  'Разработка SLA для поддержки',
  'Подготовка презентации для инвесторов',
  'Анализ конкурентов',
  'Планирование хакатона',
  'Формирование команды нового проекта',
]

function getTasksForPosition(position: string): string[] {
  if (position.includes('Developer') || position.includes('Lead Dev')) return DEV_TASKS
  if (position.includes('Designer')) return DESIGN_TASKS
  if (position.includes('QA')) return QA_TASKS
  return MANAGER_TASKS
}

function randomDate(startDay: number, endDay: number): Date {
  const day = startDay + Math.floor(Math.random() * (endDay - startDay + 1))
  return new Date(Date.UTC(2026, 4, Math.min(day, 31)))
}

function roundHalf(n: number): number {
  return Math.round(n * 2) / 2
}

type Profile = 'excellent' | 'good' | 'average' | 'poor' | 'unreliable'

function getProfile(index: number): Profile {
  const profiles: Profile[] = [
    'excellent', 'excellent', 'excellent',
    'good', 'good', 'good', 'good',
    'average', 'average', 'average', 'average', 'average',
    'poor', 'poor', 'poor', 'poor',
    'unreliable', 'unreliable', 'unreliable',
    'excellent',
  ]
  return profiles[index % profiles.length]
}

function generateTaskData(
  profile: Profile,
  deadline: Date,
  taskIndex: number
): {
  closedAt: Date | null
  isCompletedInTime: boolean
  estimateHours: number
  actualHours: number
  returnsCount: number
} {
  // estimate_hours
  const estimate =
    Math.random() < 0.7
      ? ([4, 8, 16] as number[])[Math.floor(Math.random() * 3)]
      : Math.round(2 + Math.random() * 22)

  if (profile === 'unreliable') {
    if (taskIndex < 26) {
      const actual = roundHalf(Math.max(0.5, estimate * (0.5 + Math.random() * 1.0)))
      return { closedAt: null, isCompletedInTime: false, estimateHours: estimate, actualHours: actual, returnsCount: 0 }
    }
    const closed = randomDate(1, 15)
    const inTime = closed <= deadline
    const actual = roundHalf(Math.max(0.5, inTime ? estimate * (0.7 + Math.random() * 0.5) : estimate * (1.3 + Math.random() * 1.2)))
    return { closedAt: closed, isCompletedInTime: inTime, estimateHours: estimate, actualHours: actual, returnsCount: 0 }
  }

  const hitRates: Record<Profile, number> = {
    excellent: 0.93, good: 0.80, average: 0.65, poor: 0.35, unreliable: 0,
  }
  const hitRate = hitRates[profile]

  if (Math.random() < 0.20) {
    const actual = roundHalf(Math.max(0.5, estimate * (0.5 + Math.random() * 1.0)))
    return { closedAt: null, isCompletedInTime: false, estimateHours: estimate, actualHours: actual, returnsCount: 0 }
  }

  const inTime = Math.random() < hitRate
  let closedAt: Date
  if (inTime) {
    const deadlineDay = deadline.getUTCDate()
    const closeDay = Math.max(1, deadlineDay - Math.floor(Math.random() * 5))
    closedAt = new Date(Date.UTC(2026, 4, closeDay))
  } else {
    const deadlineDay = deadline.getUTCDate()
    const closeDay = Math.min(31, deadlineDay + 1 + Math.floor(Math.random() * 7))
    closedAt = new Date(Date.UTC(2026, 4, closeDay))
  }

  // actual hours
  const actual = roundHalf(Math.max(0.5, inTime
    ? estimate * (0.7 + Math.random() * 0.5)
    : estimate * (1.3 + Math.random() * 1.2)))

  // returns count
  let returns = 0
  if (inTime) {
    const r = Math.random()
    if (r < 0.70) returns = 0
    else if (r < 0.95) returns = 1
    else returns = 2
  } else {
    const r = Math.random()
    if (r < 0.30) returns = 0
    else if (r < 0.65) returns = 1
    else if (r < 0.90) returns = 2
    else returns = 3 + Math.floor(Math.random() * 3)
  }

  return { closedAt, isCompletedInTime: inTime, estimateHours: estimate, actualHours: actual, returnsCount: returns }
}

async function main() {
  const dept = await prisma.department.findFirst()
  const period = await prisma.reportingPeriod.findFirst()

  if (!dept || !period) {
    console.error('Нет отдела или периода. Сначала запустите npm run seed')
    process.exit(1)
  }

  console.log(`Отдел: ${dept.name} | Период: ${period.label}`)

  // Clear old data
  await prisma.employeePerformanceScore.deleteMany()
  await prisma.employeeMetricValue.deleteMany()
  await prisma.task.deleteMany()
  await prisma.employee.deleteMany()
  console.log('Старые данные удалены')

  for (let i = 0; i < ALL_EMPLOYEES.length; i++) {
    const empData = ALL_EMPLOYEES[i]
    const profile = getProfile(i)
    const taskList = getTasksForPosition(empData.position)

    const employee = await prisma.employee.create({
      data: {
        id: uuidv4(),
        departmentId: dept.id,
        fullName: empData.fullName,
        position: empData.position,
        status: 'active',
      },
    })

    for (let j = 0; j < 30; j++) {
      const title = taskList[j % taskList.length]
      const deadline = randomDate(5, 28)
      const { closedAt, isCompletedInTime, estimateHours, actualHours, returnsCount } =
        generateTaskData(profile, deadline, j)

      await prisma.task.create({
        data: {
          id: uuidv4(),
          employeeId: employee.id,
          reportingPeriodId: period.id,
          title,
          deadline,
          closedAt,
          isCompletedInTime,
          estimateHours,
          actualHours,
          returnsCount,
        },
      })
    }

    await calculateAllMetricsForEmployee(employee.id, period.id)

    const score = await prisma.employeePerformanceScore.findUnique({
      where: { employeeId_reportingPeriodId: { employeeId: employee.id, reportingPeriodId: period.id } },
    })
    const scoreStr = score?.totalScore != null && score.isReliable ? `${Math.round(score.totalScore)}` : '—'
    console.log(`[${i + 1}/20] ${empData.fullName} (${profile}) — оценка: ${scoreStr}`)
  }

  console.log('\nМоковые данные успешно созданы!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
