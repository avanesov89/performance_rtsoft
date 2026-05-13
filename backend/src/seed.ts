import { v4 as uuidv4 } from 'uuid'
import prisma from './lib/prisma'

async function seed() {
  // Department
  let dept = await prisma.department.findFirst({ where: { name: 'Разработка' } })
  if (!dept) {
    dept = await prisma.department.create({
      data: { id: uuidv4(), name: 'Разработка' },
    })
    console.log('Created department: Разработка')
  } else {
    console.log('Department already exists')
  }

  // Period
  const now = new Date()
  const periodStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))
  const periodEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0))
  const monthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']
  const label = `${monthNames[now.getMonth()]} ${now.getFullYear()}`

  if (!(await prisma.reportingPeriod.findFirst({ where: { periodStart, periodEnd } }))) {
    await prisma.reportingPeriod.create({
      data: { id: uuidv4(), periodType: 'month', periodStart, periodEnd, label },
    })
    console.log(`Created period: ${label}`)
  }

  // Metric definitions
  const metricDefs = [
    {
      code: 'estimate_accuracy',
      name: 'Точность оценки времени',
      description: 'Насколько точно сотрудник оценивает время на задачи',
      valueType: 'number',
      direction: 'closer_to_target',
      targetValue: 1.0,
    },
    {
      code: 'rework_ratio',
      name: 'Среднее число возвратов',
      description: 'Сколько раз в среднем задача возвращалась в работу',
      valueType: 'number',
      direction: 'lower_is_better',
      targetValue: 0,
    },
    {
      code: 'deadline_hit_ratio',
      name: 'Доля задач в срок',
      description: 'Какая доля задач закрыта до дедлайна',
      valueType: 'percent',
      direction: 'higher_is_better',
      targetValue: 100,
    },
  ]

  for (const def of metricDefs) {
    if (!(await prisma.metricDefinition.findUnique({ where: { code: def.code } }))) {
      await prisma.metricDefinition.create({ data: { id: uuidv4(), ...def } })
      console.log(`Created metric definition: ${def.code}`)
    }
  }

  // Department metric profiles
  const profiles = [
    { code: 'estimate_accuracy', weight: 40, sortOrder: 1 },
    { code: 'rework_ratio', weight: 35, sortOrder: 2 },
    { code: 'deadline_hit_ratio', weight: 25, sortOrder: 3 },
  ]

  for (const p of profiles) {
    const def = await prisma.metricDefinition.findUnique({ where: { code: p.code } })
    if (!def) continue
    if (!(await prisma.departmentMetricProfile.findUnique({
      where: { departmentId_metricDefinitionId: { departmentId: dept.id, metricDefinitionId: def.id } },
    }))) {
      await prisma.departmentMetricProfile.create({
        data: { id: uuidv4(), departmentId: dept.id, metricDefinitionId: def.id, weight: p.weight, sortOrder: p.sortOrder },
      })
      console.log(`Created profile: ${p.code} weight=${p.weight}`)
    }
  }

  console.log('Seed complete')
}

seed().catch(console.error).finally(() => prisma.$disconnect())
