-- AlterTable
ALTER TABLE `buses` ADD COLUMN `vehicle_group` VARCHAR(40) NOT NULL DEFAULT 'COACH_A';

-- CreateIndex
CREATE INDEX `buses_vehicle_group_idx` ON `buses`(`vehicle_group`);
