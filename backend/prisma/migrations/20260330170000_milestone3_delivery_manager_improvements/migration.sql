ALTER TABLE "Settings"
ADD COLUMN "estimatedDeliveryDays" INTEGER NOT NULL DEFAULT 3;

ALTER TABLE "Order"
ADD COLUMN "deliveryProvider" TEXT,
ADD COLUMN "externalStatus" TEXT;

CREATE TABLE "DeliveryZone" (
    "id" TEXT NOT NULL,
    "wilaya" TEXT NOT NULL,
    "fee" INTEGER NOT NULL DEFAULT 900,
    "freeShippingThreshold" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeliveryZone_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DeliveryZone_wilaya_key" ON "DeliveryZone"("wilaya");
CREATE INDEX "DeliveryZone_isActive_idx" ON "DeliveryZone"("isActive");
CREATE INDEX "DeliveryZone_wilaya_isActive_idx" ON "DeliveryZone"("wilaya", "isActive");
