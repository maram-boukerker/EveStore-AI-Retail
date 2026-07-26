CREATE TABLE "ArAnalytics" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT,
    "type" TEXT NOT NULL,
    "loadTime" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArAnalytics_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ArAnalytics_productId_timestamp_idx" ON "ArAnalytics"("productId", "timestamp");
CREATE INDEX "ArAnalytics_type_timestamp_idx" ON "ArAnalytics"("type", "timestamp");
CREATE INDEX "ArAnalytics_userId_timestamp_idx" ON "ArAnalytics"("userId", "timestamp");

ALTER TABLE "ArAnalytics"
ADD CONSTRAINT "ArAnalytics_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ArAnalytics"
ADD CONSTRAINT "ArAnalytics_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
