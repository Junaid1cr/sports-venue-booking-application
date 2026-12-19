/*
  Warnings:

  - Added the required column `city` to the `Venue` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Venue` ADD COLUMN `city` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE INDEX `Venue_city_idx` ON `Venue`(`city`);
