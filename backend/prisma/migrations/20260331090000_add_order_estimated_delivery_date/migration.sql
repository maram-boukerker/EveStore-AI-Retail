ALTER TABLE "Order"
ADD COLUMN "estimatedDeliveryDate" TIMESTAMP(3);

UPDATE "Order"
SET "estimatedDeliveryDate" = "expectedDelivery"
WHERE "expectedDelivery" IS NOT NULL
  AND "estimatedDeliveryDate" IS NULL;
