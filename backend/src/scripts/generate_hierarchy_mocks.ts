import { v4 as uuidv4 } from 'uuid'
import prisma from '../lib/prisma'
import { calculateAllMetricsForEmployee } from '../services/metricsService'

const DEPARTMENTS = [
  // Under "Разработка"
  { name: 'Бэкенд', parentName: 'Разработка' },
  { name: 'Фронтенд', parentName: 'Разработка' },
  { name: 'QA', parentName: 'Разработка' },
  // Under "Бэкенд"
  { name: 'Платформа', parentName: 'Бэкенд' },
  { name: 'Биллинг', parentName: 'Бэкенд' },
  // New root dept
  { name: 'Аналитика', parentName: null },
]

const NEW_EMPLOYEES: Array<{ fullName: string; position: string; deptName: string }> = [
  { fullName: 'Дмитрий Воронов', position: 'Аналитик данных', deptName: 'Аналитика' },
  { fullName: 'Ольга Смирнова', position: 'Бизнес-аналитик', deptName: 'Аналитика' },
  { fullName: 'Артём Козлов', position: 'Senior Backend Developer', deptName: 'Биллинг' },
  { fullName: 'Ника Фёдорова', position: 'Platform Engineer', deptName: 'Платформа' },
]

async function run() {
  console.log('Generating hierarchy mocks...')

  // Find "Разработка"
  let razrabotka = await prisma.department.findFirst({ where: { name: 'Разработка' } })
  if (!razrabotka) {
    console.log('Department "Разработка" not found, creating it...')
    razrabotka = await prisma.department.create({
      data: { id: uuidv4(), name: 'Разработка', parentId: null, level: 0 },
    })
  }

  // Create sub-departments (idempotent)
  const deptMap = new Map<string, string>()
  deptMap.set('Разработка', razrabotka.id)

  for (const d of DEPARTMENTS) {
    const existing = await prisma.department.findFirst({ where: { name: d.name } })
    if (existing) {
      deptMap.set(d.name, existing.id)
      console.log(`Skipping existing dept: ${d.name}`)
      continue
    }

    const parentId = d.parentName ? deptMap.get(d.parentName) ?? null : null
    let level = 0
    if (parentId) {
      const parent = await prisma.department.findUnique({ where: { id: parentId } })
      level = (parent?.level ?? 0) + 1
    }

    const dept = await prisma.department.create({
      data: { id: uuidv4(), name: d.name, parentId, level },
    })
    deptMap.set(d.name, dept.id)
    console.log(`Created dept: ${d.name} (level ${level})`)
  }

  // Redistribute existing employees across sub-departments of Разработка
  const subDeptNames = ['Бэкенд', 'Фронтенд', 'QA']
  const subDeptIds = subDeptNames.map((n) => deptMap.get(n)!).filter(Boolean)

  const existingEmps = await prisma.employee.findMany({
    where: { departmentId: razrabotka.id, status: 'active' },
    orderBy: { fullName: 'asc' },
  })

  if (existingEmps.length > 0 && subDeptIds.length > 0) {
    // Only redistribute if they're all still in Разработка (no previous redistribution)
    const alreadyDistributed = await prisma.employee.count({ where: { departmentId: { in: subDeptIds } } })
    if (alreadyDistributed === 0) {
      console.log(`Redistributing ${existingEmps.length} employees into sub-depts...`)
      for (let i = 0; i < existingEmps.length; i++) {
        const targetDeptId = subDeptIds[i % subDeptIds.length]
        await prisma.employee.update({
          where: { id: existingEmps[i].id },
          data: { departmentId: targetDeptId },
        })
      }
    } else {
      console.log('Employees already distributed, skipping redistribution')
    }
  }

  // Add new employees (idempotent by fullName)
  const addedEmpIds: string[] = []
  for (const emp of NEW_EMPLOYEES) {
    const existing = await prisma.employee.findFirst({ where: { fullName: emp.fullName } })
    if (existing) {
      console.log(`Skipping existing employee: ${emp.fullName}`)
      continue
    }

    const deptId = deptMap.get(emp.deptName)
    if (!deptId) {
      console.log(`Dept not found for ${emp.fullName}: ${emp.deptName}`)
      continue
    }

    const created = await prisma.employee.create({
      data: { id: uuidv4(), fullName: emp.fullName, position: emp.position, departmentId: deptId },
    })
    addedEmpIds.push(created.id)
    console.log(`Created employee: ${emp.fullName}`)
  }

  // Recalculate metrics for all employees across all periods
  console.log('Recalculating metrics for all employees...')
  const periods = await prisma.reportingPeriod.findMany({ orderBy: { periodStart: 'asc' } })
  const allEmps = await prisma.employee.findMany({ where: { status: 'active' } })

  for (const period of periods) {
    for (const emp of allEmps) {
      try {
        await calculateAllMetricsForEmployee(emp.id, period.id)
      } catch (e) {
        // ignore individual failures
      }
    }
    console.log(`Recalculated period: ${period.label}`)
  }

  console.log('Done!')
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
