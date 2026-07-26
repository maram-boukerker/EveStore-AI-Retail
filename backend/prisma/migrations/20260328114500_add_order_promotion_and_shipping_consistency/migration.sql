-- AlterTable
ALTER TABLE "Order"
ADD COLUMN "promotionId" TEXT,
ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "deliveryFee" SET DEFAULT 900;

-- AlterTable
ALTER TABLE "Settings"
ALTER COLUMN "standardShippingFee" SET DEFAULT 900;

-- CreateIndex
CREATE INDEX "Order_promotionId_idx" ON "Order"("promotionId");

-- AddForeignKey
ALTER TABLE "Order"
ADD CONSTRAINT "Order_promotionId_fkey"
FOREIGN KEY ("promotionId") REFERENCES "Promotion"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- Data backfill
UPDATE "Settings"
SET "standardShippingFee" = 900
WHERE "id" = 'default' AND "standardShippingFee" = 600;
