import prisma from '../lib/prisma'

function randChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function roundHalf(n: number): number {
  return Math.round(n * 2) / 2
}

async function migrate() {
  const tasks = await prisma.task.findMany()
  let updated = 0
  let skipped = 0

  for (const task of tasks) {
    if (task.estimateHours != null && task.actualHours != null) {
      skipped++
      continue
    }

    // estimate_hours: 70% from [4,8,16], 30% random 2-24
    const estimate =
      Math.random() < 0.7
        ? randChoice([4, 8, 16])
        : Math.round(2 + Math.random() * 22)

    // actual_hours
    let actual: number
    if (task.closedAt == null) {
      actual = roundHalf(estimate * (0.5 + Math.random() * 1.0))
    } else if (task.isCompletedInTime) {
      actual = roundHalf(estimate * (0.7 + Math.random() * 0.5))
    } else {
      actual = roundHalf(estimate * (1.3 + Math.random() * 1.2))
    }
    actual = Math.max(0.5, actual)

    // returns_count
    let returns = 0
    if (task.closedAt == null) {
      returns = 0
    } else if (task.isCompletedInTime) {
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

    await prisma.task.update({
      where: { id: task.id },
      data: { estimateHours: estimate, actualHours: actual, returnsCount: returns },
    })
    updated++
  }

  console.log(`Migration complete: ${updated} updated, ${skipped} skipped`)
}

migrate().catch(console.error).finally(() => prisma.$disconnect())
