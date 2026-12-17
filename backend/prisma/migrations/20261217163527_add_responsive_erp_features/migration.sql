-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "isPinned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "postedByName" TEXT,
ADD COLUMN     "postedByRole" "AuthRole" NOT NULL DEFAULT 'ADMIN',
ADD COLUMN     "postedByStaffId" TEXT,
ADD COLUMN     "targetSubject" TEXT;

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "photoKey" TEXT;

-- CreateTable
CREATE TABLE "TeacherSubjectAssignment" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherSubjectAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeStatement" (
    "id" TEXT NOT NULL,
    "statementNumber" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalFees" DOUBLE PRECISION NOT NULL,
    "totalScholarship" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netPayable" DOUBLE PRECISION NOT NULL,
    "totalPaid" DOUBLE PRECISION NOT NULL,
    "balanceDue" DOUBLE PRECISION NOT NULL,
    "remarks" TEXT,
    "issuedByAdminId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeStatement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAcademicResult" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "section" TEXT,
    "totalMarksObtained" DOUBLE PRECISION NOT NULL,
    "totalMaxMarks" DOUBLE PRECISION NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "grade" TEXT NOT NULL,
    "resultStatus" TEXT NOT NULL DEFAULT 'PASSED',
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentAcademicResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Happening" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'ACHIEVEMENT',
    "mediaType" TEXT NOT NULL DEFAULT 'NONE',
    "mediaKey" TEXT,
    "externalMediaUrl" TEXT,
    "eventDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdByAdminId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Happening_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeacherSubjectAssignment_employeeId_isActive_idx" ON "TeacherSubjectAssignment"("employeeId", "isActive");

-- CreateIndex
CREATE INDEX "TeacherSubjectAssignment_className_section_subject_idx" ON "TeacherSubjectAssignment"("className", "section", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherSubjectAssignment_employeeId_className_section_subje_key" ON "TeacherSubjectAssignment"("employeeId", "className", "section", "subject", "academicYear");

-- CreateIndex
CREATE UNIQUE INDEX "FeeStatement_statementNumber_key" ON "FeeStatement"("statementNumber");

-- CreateIndex
CREATE INDEX "FeeStatement_studentId_issuedAt_idx" ON "FeeStatement"("studentId", "issuedAt");

-- CreateIndex
CREATE INDEX "FeeStatement_academicYear_idx" ON "FeeStatement"("academicYear");

-- CreateIndex
CREATE INDEX "StudentAcademicResult_studentId_academicYear_idx" ON "StudentAcademicResult"("studentId", "academicYear");

-- CreateIndex
CREATE UNIQUE INDEX "StudentAcademicResult_studentId_academicYear_className_key" ON "StudentAcademicResult"("studentId", "academicYear", "className");

-- CreateIndex
CREATE INDEX "Happening_isPublished_eventDate_idx" ON "Happening"("isPublished", "eventDate");

-- CreateIndex
CREATE INDEX "Happening_category_idx" ON "Happening"("category");

-- CreateIndex
CREATE INDEX "Notification_isPinned_createdAt_idx" ON "Notification"("isPinned", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_postedByStaffId_idx" ON "Notification"("postedByStaffId");

-- AddForeignKey
ALTER TABLE "TeacherSubjectAssignment" ADD CONSTRAINT "TeacherSubjectAssignment_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeStatement" ADD CONSTRAINT "FeeStatement_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAcademicResult" ADD CONSTRAINT "StudentAcademicResult_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
