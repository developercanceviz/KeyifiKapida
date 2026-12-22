-- AlterTable
ALTER TABLE "product_variants" ADD COLUMN     "saleEndsAt" TIMESTAMP(3),
ADD COLUMN     "salePriceTry" DECIMAL(10,2),
ADD COLUMN     "saleStartsAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "dealCards" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "heroImageMobileUrl" TEXT;

