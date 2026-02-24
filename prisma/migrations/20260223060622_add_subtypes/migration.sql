-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CourseType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CourseType_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CourseType" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CourseType" ("createdAt", "id", "name", "updatedAt") SELECT "createdAt", "id", "name", "updatedAt" FROM "CourseType";
DROP TABLE "CourseType";
ALTER TABLE "new_CourseType" RENAME TO "CourseType";
CREATE UNIQUE INDEX "CourseType_name_parentId_key" ON "CourseType"("name", "parentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
