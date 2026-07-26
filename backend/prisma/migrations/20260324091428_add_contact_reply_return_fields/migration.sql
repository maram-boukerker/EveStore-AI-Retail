-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "reply" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "refundAmount" INTEGER,
ADD COLUMN     "refundReason" TEXT,
ADD COLUMN     "refundedAt" TIMESTAMP(3),
ADD COLUMN     "shippedAt" TIMESTAMP(3),
ADD COLUMN     "trackingNumber" TEXT;

-- AlterTable
ALTER TABLE "ReturnRequest" ADD COLUMN     "adminResponse" TEXT,
ADD COLUMN     "refundAmount" INTEGER,
ADD COLUMN     "refundStatus" TEXT;

-- AlterTable
ALTER TABLE "Subscriber" ADD COLUMN     "unsubscribedAt" TIMESTAMP(3);
