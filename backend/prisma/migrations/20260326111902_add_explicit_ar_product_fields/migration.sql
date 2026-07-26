-- CreateEnum
CREATE TYPE "RealtimeArMode" AS ENUM ('none', 'space', 'virtual_try_on');

-- AlterTable
ALTER TABLE "AiTryOn" ADD COLUMN     "provider" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "aiTryOnEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "aiTryOnEndpoint" TEXT,
ADD COLUMN     "aiTryOnProvider" TEXT,
ADD COLUMN     "realtimeAssetId" TEXT,
ADD COLUMN     "realtimeEmbedUrl" TEXT,
ADD COLUMN     "realtimeLaunchUrl" TEXT,
ADD COLUMN     "realtimeMode" "RealtimeArMode" NOT NULL DEFAULT 'none',
ADD COLUMN     "realtimeProvider" TEXT;

-- Clean up orphaned AI try-on records before enforcing the product foreign key.
DELETE FROM "AiTryOn"
WHERE "productId" NOT IN (SELECT "id" FROM "Product");

-- Backfill explicit product AR fields from the legacy features JSON.
UPDATE "Product"
SET
  "aiTryOnEnabled" = COALESCE(("features"->>'aiTryOn')::boolean, false),
  "aiTryOnProvider" = CASE
    WHEN COALESCE(("features"->>'aiTryOn')::boolean, false) THEN 'Gemini'
    ELSE NULL
  END,
  "aiTryOnEndpoint" = CASE
    WHEN COALESCE(("features"->>'aiTryOn')::boolean, false) THEN '/api/ai-try-on'
    ELSE NULL
  END,
  "realtimeMode" = CASE
    WHEN COALESCE(("features"->>'virtualTryOn')::boolean, false) THEN 'virtual_try_on'::"RealtimeArMode"
    WHEN COALESCE(("features"->>'seeInSpace')::boolean, false) THEN 'space'::"RealtimeArMode"
    ELSE 'none'::"RealtimeArMode"
  END,
  "realtimeProvider" = CASE
    WHEN COALESCE(("features"->>'virtualTryOn')::boolean, false)
      OR COALESCE(("features"->>'seeInSpace')::boolean, false)
    THEN 'MyWebAR'
    ELSE NULL
  END
WHERE "features" IS NOT NULL;

-- Backfill existing try-on records with the current provider.
UPDATE "AiTryOn"
SET "provider" = 'Gemini'
WHERE "provider" IS NULL;

-- AddForeignKey
ALTER TABLE "AiTryOn" ADD CONSTRAINT "AiTryOn_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
