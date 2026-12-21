-- AlterEnum
BEGIN;
CREATE TYPE "OrderStatus_new" AS ENUM ('PENDING', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED');
ALTER TABLE "public"."orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "status" TYPE "OrderStatus_new" USING ("status"::text::"OrderStatus_new");
ALTER TABLE "order_events" ALTER COLUMN "status" TYPE "OrderStatus_new" USING ("status"::text::"OrderStatus_new");
ALTER TYPE "OrderStatus" RENAME TO "OrderStatus_old";
ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";
DROP TYPE "public"."OrderStatus_old";
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "accessToken" TEXT NOT NULL,
ADD COLUMN     "deliveryDate" DATE NOT NULL,
ADD COLUMN     "deliveryZoneName" TEXT NOT NULL,
ADD COLUMN     "guest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "slotEnd" TEXT NOT NULL,
ADD COLUMN     "slotStart" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "legal_pages" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "updatedLabel" TEXT,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "legal_pages_pkey" PRIMARY KEY ("slug")
);

-- Move existing privacy text into legal_pages before the settings columns are dropped
INSERT INTO "legal_pages" ("slug", "title", "updatedLabel", "sections", "updatedAt")
SELECT 'gizlilik-politikasi', 'Gizlilik Politikası', "privacyUpdated", "privacySections", CURRENT_TIMESTAMP
FROM "store_settings" WHERE "id" = 1 AND jsonb_array_length("privacySections") > 0;
INSERT INTO "legal_pages" ("slug", "title", "updatedLabel", "sections", "updatedAt")
SELECT 'mesafeli-satis-sozlesmesi', 'Mesafeli Satış Sözleşmesi', "salesTermsUpdated", "salesTermsSections", CURRENT_TIMESTAMP
FROM "store_settings" WHERE "id" = 1 AND jsonb_array_length("salesTermsSections") > 0;

-- AlterTable
ALTER TABLE "store_settings" DROP COLUMN "deliveryFee",
DROP COLUMN "freeDeliveryThreshold",
DROP COLUMN "privacySections",
DROP COLUMN "privacyUpdated",
DROP COLUMN "salesTermsSections",
DROP COLUMN "salesTermsUpdated",
ADD COLUMN     "bookingDaysAhead" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "chamberRegistryNo" TEXT,
ADD COLUMN     "closedDates" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "etbisNo" TEXT,
ADD COLUMN     "etbisUrl" TEXT,
ADD COLUMN     "foodRegistrationNo" TEXT,
ADD COLUMN     "gaMeasurementId" TEXT,
ADD COLUMN     "sellerAddress" TEXT,
ADD COLUMN     "sellerName" TEXT,
ADD COLUMN     "slotCutoffMinutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "taxNumber" TEXT,
ADD COLUMN     "taxOffice" TEXT;

-- CreateTable
CREATE TABLE "order_documents" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "version" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_zones" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fee" DECIMAL(10,2) NOT NULL,
    "minOrderAmount" DECIMAL(10,2),
    "freeDeliveryThreshold" DECIMAL(10,2),
    "areas" JSONB NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delivery_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_slots" (
    "id" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "capacity" INTEGER,
    "weekdays" INTEGER[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "delivery_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_documents_orderId_idx" ON "order_documents"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "orders_accessToken_key" ON "orders"("accessToken");

-- CreateIndex
CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");

-- CreateIndex
CREATE INDEX "orders_deliveryDate_slotStart_idx" ON "orders"("deliveryDate", "slotStart");

-- AddForeignKey
ALTER TABLE "order_documents" ADD CONSTRAINT "order_documents_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

