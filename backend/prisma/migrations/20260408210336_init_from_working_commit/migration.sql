/*
  Warnings:

  - You are about to drop the column `approvedAmount` on the `ReturnRequest` table. All the data in the column will be lost.
  - You are about to drop the column `refundedAt` on the `ReturnRequest` table. All the data in the column will be lost.
  - You are about to drop the column `returnReceivedAt` on the `ReturnRequest` table. All the data in the column will be lost.
  - You are about to drop the column `returnShippedAt` on the `ReturnRequest` table. All the data in the column will be lost.
  - You are about to drop the column `trackingNumber` on the `ReturnRequest` table. All the data in the column will be lost.
  - The `status` column on the `ReturnRequest` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `refundStatus` column on the `ReturnRequest` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- DropIndex
DROP INDEX "ReturnRequest_status_idx";

-- AlterTable
ALTER TABLE "ReturnRequest" DROP COLUMN "approvedAmount",
DROP COLUMN "refundedAt",
DROP COLUMN "returnReceivedAt",
DROP COLUMN "returnShippedAt",
DROP COLUMN "trackingNumber",
ADD COLUMN     "refundAmount" INTEGER,
DROP COLUMN "status",
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'pending',
DROP COLUMN "refundStatus",
ADD COLUMN     "refundStatus" TEXT;

-- DropEnum
DROP TYPE "RefundStatus";

-- DropEnum
DROP TYPE "ReturnStatus";
