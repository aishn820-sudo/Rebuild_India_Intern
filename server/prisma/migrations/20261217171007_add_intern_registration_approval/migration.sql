-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'INTERN',
    "accountStatus" TEXT NOT NULL DEFAULT 'APPROVED',
    "college" TEXT,
    "designation" TEXT NOT NULL DEFAULT 'Technology & Digital Outreach Intern',
    "reportingTo" TEXT NOT NULL DEFAULT 'Bharath GC, Executive Director',
    "internshipDuration" TEXT NOT NULL DEFAULT '1 year',
    "startDate" DATETIME,
    "phone" TEXT,
    "bio" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("bio", "createdAt", "designation", "email", "id", "internshipDuration", "isActive", "name", "passwordHash", "phone", "reportingTo", "role", "startDate", "updatedAt") SELECT "bio", "createdAt", "designation", "email", "id", "internshipDuration", "isActive", "name", "passwordHash", "phone", "reportingTo", "role", "startDate", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE INDEX "User_isActive_idx" ON "User"("isActive");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
