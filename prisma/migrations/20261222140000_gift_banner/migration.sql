-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "giftBannerEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "giftBannerText" TEXT,
ADD COLUMN     "giftBannerTitle" TEXT;

