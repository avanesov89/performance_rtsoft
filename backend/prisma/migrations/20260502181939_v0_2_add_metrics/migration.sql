/*
  Warnings:

  - You are about to drop the column `metric_code` on the `employee_metric_values` table. All the data in the column will be lost.
  - You are about to drop the column `tasks_in_time` on the `employee_metric_values` table. All the data in the column will be lost.
  - You are about to drop the column `tasks_total` on the `employee_metric_values` table. All the data in the column will be lost.
  - Added the required column `metric_definition_id` to the `employee_metric_values` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "metric_definitions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "value_type" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "target_value" REAL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "department_metric_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "department_id" TEXT NOT NULL,
    "metric_definition_id" TEXT NOT NULL,
    "weight" REAL NOT NULL,
    "sort_order" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "department_metric_profiles_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "department_metric_profiles_metric_definition_id_fkey" FOREIGN KEY ("metric_definition_id") REFERENCES "metric_definitions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "employee_performance_scores" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employee_id" TEXT NOT NULL,
    "reporting_period_id" TEXT NOT NULL,
    "department_id_at_calculation" TEXT NOT NULL,
    "total_score" REAL,
    "metrics_count_total" INTEGER NOT NULL,
    "metrics_count_filled" INTEGER NOT NULL,
    "coverage_ratio" REAL NOT NULL,
    "is_reliable" BOOLEAN NOT NULL,
    "calculated_at" DATETIME NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "employee_performance_scores_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "employee_performance_scores_reporting_period_id_fkey" FOREIGN KEY ("reporting_period_id") REFERENCES "reporting_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "employee_performance_scores_department_id_at_calculation_fkey" FOREIGN KEY ("department_id_at_calculation") REFERENCES "departments" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_employee_metric_values" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employee_id" TEXT NOT NULL,
    "reporting_period_id" TEXT NOT NULL,
    "metric_definition_id" TEXT NOT NULL,
    "raw_value" REAL,
    "normalized_value" REAL,
    "data_points_count" INTEGER,
    "data_points_passed" INTEGER,
    "is_reliable" BOOLEAN NOT NULL DEFAULT false,
    "calculated_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "employee_metric_values_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "employee_metric_values_reporting_period_id_fkey" FOREIGN KEY ("reporting_period_id") REFERENCES "reporting_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "employee_metric_values_metric_definition_id_fkey" FOREIGN KEY ("metric_definition_id") REFERENCES "metric_definitions" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_employee_metric_values" ("calculated_at", "created_at", "employee_id", "id", "is_reliable", "normalized_value", "raw_value", "reporting_period_id", "updated_at") SELECT "calculated_at", "created_at", "employee_id", "id", "is_reliable", "normalized_value", "raw_value", "reporting_period_id", "updated_at" FROM "employee_metric_values";
DROP TABLE "employee_metric_values";
ALTER TABLE "new_employee_metric_values" RENAME TO "employee_metric_values";
CREATE UNIQUE INDEX "employee_metric_values_employee_id_reporting_period_id_metric_definition_id_key" ON "employee_metric_values"("employee_id", "reporting_period_id", "metric_definition_id");
CREATE TABLE "new_tasks" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employee_id" TEXT NOT NULL,
    "reporting_period_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "deadline" DATETIME NOT NULL,
    "closed_at" DATETIME,
    "is_completed_in_time" BOOLEAN NOT NULL DEFAULT false,
    "estimate_hours" REAL,
    "actual_hours" REAL,
    "returns_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "tasks_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "tasks_reporting_period_id_fkey" FOREIGN KEY ("reporting_period_id") REFERENCES "reporting_periods" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_tasks" ("closed_at", "created_at", "deadline", "employee_id", "id", "is_completed_in_time", "reporting_period_id", "title", "updated_at") SELECT "closed_at", "created_at", "deadline", "employee_id", "id", "is_completed_in_time", "reporting_period_id", "title", "updated_at" FROM "tasks";
DROP TABLE "tasks";
ALTER TABLE "new_tasks" RENAME TO "tasks";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "metric_definitions_code_key" ON "metric_definitions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "department_metric_profiles_department_id_metric_definition_id_key" ON "department_metric_profiles"("department_id", "metric_definition_id");

-- CreateIndex
CREATE UNIQUE INDEX "employee_performance_scores_employee_id_reporting_period_id_key" ON "employee_performance_scores"("employee_id", "reporting_period_id");
