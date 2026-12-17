-- AlterTable
ALTER TABLE "ExamResult" ADD COLUMN     "enteredByName" TEXT,
ADD COLUMN     "enteredByStaffId" TEXT;

-- AlterTable
ALTER TABLE "ExamSchedule" ADD COLUMN     "createdByStaffId" TEXT;

-- AlterTable
ALTER TABLE "FeeRecord" ADD COLUMN     "feeCategory" TEXT NOT NULL DEFAULT 'TUITION',
ADD COLUMN     "originalAmount" DOUBLE PRECISION,
ADD COLUMN     "scholarshipDiscount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "scholarshipLabel" TEXT;

-- CreateTable
CREATE TABLE "TransportRoute" (
    "id" TEXT NOT NULL,
    "routeCode" TEXT NOT NULL,
    "routeName" TEXT NOT NULL,
    "campusName" TEXT NOT NULL,
    "vehicleNumber" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "attendantName" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 40,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransportStop" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "stopName" TEXT NOT NULL,
    "pickupTime" TEXT NOT NULL,
    "dropTime" TEXT NOT NULL,
    "distanceKm" DOUBLE PRECISION,
    "monthlyFee" DOUBLE PRECISION NOT NULL,
    "sequenceOrder" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentTransport" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY',
    "optedFeeAmount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "optedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "feeRecordId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentTransport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScholarshipScheme" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "testDate" DATE,
    "registrationDeadline" DATE,
    "discountType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "maxDiscountValue" DOUBLE PRECISION NOT NULL,
    "eligibilityCriteria" TEXT,
    "applicableFeeCategory" TEXT NOT NULL DEFAULT 'ALL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScholarshipScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentScholarship" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "schemeId" TEXT NOT NULL,
    "applicationStatus" TEXT NOT NULL DEFAULT 'APPLIED',
    "testScore" DOUBLE PRECISION,
    "maxScore" DOUBLE PRECISION,
    "discountType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "discountValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "awardedByAdminId" TEXT,
    "awardedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentScholarship_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TransportRoute_routeCode_key" ON "TransportRoute"("routeCode");

-- CreateIndex
CREATE INDEX "TransportRoute_campusName_idx" ON "TransportRoute"("campusName");

-- CreateIndex
CREATE INDEX "TransportRoute_isActive_idx" ON "TransportRoute"("isActive");

-- CreateIndex
CREATE INDEX "TransportStop_routeId_sequenceOrder_idx" ON "TransportStop"("routeId", "sequenceOrder");

-- CreateIndex
CREATE UNIQUE INDEX "TransportStop_routeId_stopName_key" ON "TransportStop"("routeId", "stopName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentTransport_studentId_key" ON "StudentTransport"("studentId");

-- CreateIndex
CREATE INDEX "StudentTransport_routeId_idx" ON "StudentTransport"("routeId");

-- CreateIndex
CREATE INDEX "StudentTransport_stopId_idx" ON "StudentTransport"("stopId");

-- CreateIndex
CREATE INDEX "StudentTransport_status_idx" ON "StudentTransport"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ScholarshipScheme_code_key" ON "ScholarshipScheme"("code");

-- CreateIndex
CREATE INDEX "ScholarshipScheme_isActive_idx" ON "ScholarshipScheme"("isActive");

-- CreateIndex
CREATE INDEX "StudentScholarship_studentId_applicationStatus_idx" ON "StudentScholarship"("studentId", "applicationStatus");

-- CreateIndex
CREATE INDEX "StudentScholarship_schemeId_idx" ON "StudentScholarship"("schemeId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentScholarship_studentId_schemeId_key" ON "StudentScholarship"("studentId", "schemeId");

-- CreateIndex
CREATE INDEX "ExamResult_enteredByStaffId_idx" ON "ExamResult"("enteredByStaffId");

-- CreateIndex
CREATE INDEX "ExamSchedule_createdByStaffId_idx" ON "ExamSchedule"("createdByStaffId");

-- CreateIndex
CREATE INDEX "FeeRecord_feeCategory_idx" ON "FeeRecord"("feeCategory");

-- AddForeignKey
ALTER TABLE "TransportStop" ADD CONSTRAINT "TransportStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTransport" ADD CONSTRAINT "StudentTransport_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTransport" ADD CONSTRAINT "StudentTransport_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTransport" ADD CONSTRAINT "StudentTransport_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "TransportStop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentScholarship" ADD CONSTRAINT "StudentScholarship_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentScholarship" ADD CONSTRAINT "StudentScholarship_schemeId_fkey" FOREIGN KEY ("schemeId") REFERENCES "ScholarshipScheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;
