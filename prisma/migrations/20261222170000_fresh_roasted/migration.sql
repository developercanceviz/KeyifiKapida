-- AlterTable
ALTER TABLE "products" ADD COLUMN     "freshRoasted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "roastedText" TEXT,
ADD COLUMN     "roastedTitle" TEXT;

