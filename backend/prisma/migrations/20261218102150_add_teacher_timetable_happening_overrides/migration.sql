-- AlterTable
ALTER TABLE "Happening" ADD COLUMN     "postedByName" TEXT,
ADD COLUMN     "postedByRole" "AuthRole" NOT NULL DEFAULT 'ADMIN',
ADD COLUMN     "postedByStaffId" TEXT,
ALTER COLUMN "createdByAdminId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Timetable" ADD COLUMN     "employeeId" TEXT;

-- CreateTable
CREATE TABLE "TimetableOverride" (
    "id" TEXT NOT NULL,
    "timetableId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'TEACHER_ABSENT',
    "note" TEXT,
    "markedByStaffId" TEXT,
    "markedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableOverride_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimetableOverride_date_idx" ON "TimetableOverride"("date");

-- CreateIndex
CREATE INDEX "TimetableOverride_timetableId_idx" ON "TimetableOverride"("timetableId");

-- CreateIndex
CREATE UNIQUE INDEX "TimetableOverride_timetableId_date_key" ON "TimetableOverride"("timetableId", "date");

-- CreateIndex
CREATE INDEX "Happening_postedByStaffId_idx" ON "Happening"("postedByStaffId");

-- CreateIndex
CREATE INDEX "Timetable_employeeId_idx" ON "Timetable"("employeeId");

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableOverride" ADD CONSTRAINT "TimetableOverride_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE CASCADE ON UPDATE CASCADE;
