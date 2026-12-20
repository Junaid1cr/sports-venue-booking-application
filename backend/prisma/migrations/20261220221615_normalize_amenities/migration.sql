-- Normalize Venue.amenities (CSV string) into Amenity + VenueAmenity (M2M).

-- CreateTable
CREATE TABLE `Amenity` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `Amenity_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VenueAmenity` (
    `venueId` VARCHAR(191) NOT NULL,
    `amenityId` VARCHAR(191) NOT NULL,

    INDEX `VenueAmenity_amenityId_idx`(`amenityId`),
    PRIMARY KEY (`venueId`, `amenityId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `VenueAmenity` ADD CONSTRAINT `VenueAmenity_venueId_fkey` FOREIGN KEY (`venueId`) REFERENCES `Venue`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VenueAmenity` ADD CONSTRAINT `VenueAmenity_amenityId_fkey` FOREIGN KEY (`amenityId`) REFERENCES `Amenity`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: one Amenity row per distinct name across all venues' CSV.
INSERT INTO `Amenity` (`id`, `name`)
SELECT DISTINCT CONCAT('amn_', LOWER(REPLACE(TRIM(j.name), ' ', '_'))), TRIM(j.name)
FROM `Venue` v
JOIN JSON_TABLE(
  CONCAT('["', REPLACE(v.amenities, ',', '","'), '"]'),
  '$[*]' COLUMNS (name VARCHAR(80) PATH '$')
) j
WHERE v.amenities <> '' AND TRIM(j.name) <> '';

-- Backfill: link each venue to its amenities.
INSERT INTO `VenueAmenity` (`venueId`, `amenityId`)
SELECT DISTINCT v.id, CONCAT('amn_', LOWER(REPLACE(TRIM(j.name), ' ', '_')))
FROM `Venue` v
JOIN JSON_TABLE(
  CONCAT('["', REPLACE(v.amenities, ',', '","'), '"]'),
  '$[*]' COLUMNS (name VARCHAR(80) PATH '$')
) j
WHERE v.amenities <> '' AND TRIM(j.name) <> '';

-- Drop the old CSV column.
ALTER TABLE `Venue` DROP COLUMN `amenities`;
