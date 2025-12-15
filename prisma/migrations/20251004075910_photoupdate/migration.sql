/*
  Warnings:

  - You are about to drop the column `filename` on the `Photo` table. All the data in the column will be lost.
  - You are about to drop the column `height` on the `Photo` table. All the data in the column will be lost.
  - You are about to drop the column `width` on the `Photo` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Photo" DROP COLUMN "filename",
DROP COLUMN "height",
DROP COLUMN "width";
