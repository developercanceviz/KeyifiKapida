-- AlterTable
ALTER TABLE "customer_addresses" ADD COLUMN     "buildingNo" TEXT,
ADD COLUMN     "directions" TEXT,
ADD COLUMN     "flat" TEXT,
ADD COLUMN     "floor" TEXT,
ADD COLUMN     "street" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "giftNote" TEXT;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "googleMapsUrl" TEXT,
ADD COLUMN     "googleRating" DECIMAL(2,1),
ADD COLUMN     "googleReviewCount" INTEGER,
ADD COLUMN     "moods" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "product_reviews" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "customerId" TEXT,
    "authorName" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_alerts" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantLabel" TEXT,
    "contact" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notifiedAt" TIMESTAMP(3),

    CONSTRAINT "stock_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_reviews_productId_isPublished_idx" ON "product_reviews"("productId", "isPublished");

-- CreateIndex
CREATE UNIQUE INDEX "product_reviews_orderId_productId_key" ON "product_reviews"("orderId", "productId");

-- CreateIndex
CREATE INDEX "stock_alerts_notifiedAt_idx" ON "stock_alerts"("notifiedAt");

-- CreateIndex
CREATE UNIQUE INDEX "stock_alerts_productId_contact_key" ON "stock_alerts"("productId", "contact");

-- AddForeignKey
ALTER TABLE "product_reviews" ADD CONSTRAINT "product_reviews_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_reviews" ADD CONSTRAINT "product_reviews_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

