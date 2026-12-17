-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "photoKey" TEXT;

-- CreateTable
CREATE TABLE "SchoolAuthority" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "roleBadge" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "department" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "officeHours" TEXT,
    "photoKey" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolAuthority_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SchoolAuthority_isActive_displayOrder_idx" ON "SchoolAuthority"("isActive", "displayOrder");
