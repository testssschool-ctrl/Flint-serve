/*
  Warnings:

  - You are about to drop the column `deliveryStatus` on the `Cart` table. All the data in the column will be lost.
  - You are about to drop the column `paymentStatus` on the `Cart` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Cart" DROP COLUMN "deliveryStatus",
DROP COLUMN "paymentStatus";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "confirm" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "deliveryStatus" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paymentStatus" BOOLEAN NOT NULL DEFAULT false;
