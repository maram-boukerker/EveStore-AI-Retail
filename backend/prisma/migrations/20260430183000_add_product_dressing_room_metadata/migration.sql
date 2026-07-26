-- AlterTable
ALTER TABLE "Product"
ADD COLUMN "dressingRoomLayer" TEXT,
ADD COLUMN "dressingRoomPosition" JSONB,
ADD COLUMN "dressingRoomScale" DOUBLE PRECISION;
