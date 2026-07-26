-- AlterTable
ALTER TABLE "Product" ADD COLUMN "featuredOrder" INTEGER;

-- CreateTable
CREATE TABLE "UserSegment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "conditions" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SegmentPromotion" (
    "id" TEXT NOT NULL,
    "segmentId" TEXT NOT NULL,
    "promotionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SegmentPromotion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Product_featuredOrder_idx" ON "Product"("featuredOrder");

-- CreateIndex
CREATE UNIQUE INDEX "UserSegment_name_key" ON "UserSegment"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SegmentPromotion_segmentId_promotionId_key" ON "SegmentPromotion"("segmentId", "promotionId");

-- CreateIndex
CREATE INDEX "SegmentPromotion_segmentId_idx" ON "SegmentPromotion"("segmentId");

-- CreateIndex
CREATE INDEX "SegmentPromotion_promotionId_idx" ON "SegmentPromotion"("promotionId");

-- AddForeignKey
ALTER TABLE "SegmentPromotion" ADD CONSTRAINT "SegmentPromotion_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "UserSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SegmentPromotion" ADD CONSTRAINT "SegmentPromotion_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Promotion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
