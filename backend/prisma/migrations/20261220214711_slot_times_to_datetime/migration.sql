-- Convert Slot.date (DATE) + startTime/endTime ("HH:mm") into absolute DateTime
-- instants. Existing times are IST wall-clock, so subtract 5:30 to store UTC.

-- Add the new DateTime columns (nullable while we backfill).
ALTER TABLE `Slot` ADD COLUMN `startTimeDt` DATETIME(3) NULL,
    ADD COLUMN `endTimeDt` DATETIME(3) NULL;

-- Backfill from date + "HH:mm", read as IST (UTC+5:30), stored as UTC.
UPDATE `Slot` SET
  `startTimeDt` = STR_TO_DATE(CONCAT(DATE_FORMAT(`date`, '%Y-%m-%d'), ' ', `startTime`), '%Y-%m-%d %H:%i') - INTERVAL 330 MINUTE,
  `endTimeDt`   = STR_TO_DATE(CONCAT(DATE_FORMAT(`date`, '%Y-%m-%d'), ' ', `endTime`),   '%Y-%m-%d %H:%i') - INTERVAL 330 MINUTE;

-- Create the replacement index first so the venueId foreign key always keeps a
-- covering index while the old date-based indexes are dropped.
CREATE INDEX `Slot_venueId_startTime_idx` ON `Slot`(`venueId`, `startTimeDt`);

-- Drop the old indexes and columns.
ALTER TABLE `Slot` DROP INDEX `Slot_venueId_date_startTime_key`;
ALTER TABLE `Slot` DROP INDEX `Slot_venueId_date_idx`;
ALTER TABLE `Slot` DROP COLUMN `date`,
    DROP COLUMN `startTime`,
    DROP COLUMN `endTime`;

-- Put the new columns in place as NOT NULL (the index follows the rename).
ALTER TABLE `Slot` CHANGE COLUMN `startTimeDt` `startTime` DATETIME(3) NOT NULL,
    CHANGE COLUMN `endTimeDt` `endTime` DATETIME(3) NOT NULL;

-- Recreate the unique key on the new startTime.
ALTER TABLE `Slot` ADD UNIQUE INDEX `Slot_venueId_startTime_key`(`venueId`, `startTime`);
