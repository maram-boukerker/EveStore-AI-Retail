/*
  Warnings:

  - You are about to drop the column `refundAmount` on the `ReturnRequest` table. All the data in the column will be lost.
  - The `status` column on the `ReturnRequest` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `refundStatus` column on the `ReturnRequest` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM ('pending', 'approved', 'rejected', 'return_shipped', 'return_received', 'refunded', 'cancelled');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('pending', 'processing', 'completed', 'failed');

-- AlterTable
ALTER TABLE "ReturnRequest" DROP COLUMN "refundAmount",
ADD COLUMN     "approvedAmount" INTEGER,
ADD COLUMN     "refundedAt" TIMESTAMP(3),
ADD COLUMN     "returnReceivedAt" TIMESTAMP(3),
ADD COLUMN     "returnShippedAt" TIMESTAMP(3),
ADD COLUMN     "trackingNumber" TEXT,
DROP COLUMN "status",
ADD COLUMN     "status" "ReturnStatus" NOT NULL DEFAULT 'pending',
DROP COLUMN "refundStatus",
ADD COLUMN     "refundStatus" "RefundStatus" DEFAULT 'pending';

-- CreateIndex
CREATE INDEX "ReturnRequest_status_idx" ON "ReturnRequest"("status");
