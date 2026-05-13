-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_reporting_periods" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "period_type" TEXT NOT NULL,
    "period_start" DATETIME NOT NULL,
    "period_end" DATETIME NOT NULL,
    "label" TEXT NOT NULL,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_reporting_periods" ("created_at", "id", "label", "period_end", "period_start", "period_type") SELECT "created_at", "id", "label", "period_end", "period_start", "period_type" FROM "reporting_periods";
DROP TABLE "reporting_periods";
ALTER TABLE "new_reporting_periods" RENAME TO "reporting_periods";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
