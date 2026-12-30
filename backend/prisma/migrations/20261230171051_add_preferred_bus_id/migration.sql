-- AlterTable
ALTER TABLE `booking_requests` ADD COLUMN `preferred_bus_id` INTEGER NULL;

-- CreateIndex
CREATE INDEX `booking_requests_preferred_bus_id_idx` ON `booking_requests`(`preferred_bus_id`);

-- AddForeignKey
ALTER TABLE `booking_requests` ADD CONSTRAINT `booking_requests_preferred_bus_id_fkey` FOREIGN KEY (`preferred_bus_id`) REFERENCES `buses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
