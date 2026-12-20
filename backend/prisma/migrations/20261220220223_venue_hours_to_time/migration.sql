-- Venue openTime/closeTime are recurring daily hours (time-of-day only).
-- Convert the "HH:mm" strings to MySQL TIME; existing values cast cleanly.
ALTER TABLE `Venue` MODIFY `closeTime` TIME NOT NULL,
    MODIFY `openTime` TIME NOT NULL;
