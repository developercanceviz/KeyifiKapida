-- AlterTable
ALTER TABLE "product_images" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'image',
ADD COLUMN     "poster" TEXT;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "heroSlides" JSONB NOT NULL DEFAULT '[]';

