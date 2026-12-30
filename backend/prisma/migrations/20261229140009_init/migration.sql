-- CreateTable
CREATE TABLE `admins` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('OWNER', 'ADMIN') NOT NULL DEFAULT 'OWNER',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admins_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `buses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(140) NOT NULL,
    `slug` VARCHAR(140) NOT NULL,
    `registration_number` VARCHAR(40) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `ac_type` ENUM('AC', 'NON_AC', 'BOTH') NOT NULL DEFAULT 'BOTH',
    `short_description` VARCHAR(255) NOT NULL,
    `description` TEXT NOT NULL,
    `facilities` JSON NOT NULL,
    `main_image` VARCHAR(500) NOT NULL,
    `gallery_images` JSON NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `is_manually_unavailable` BOOLEAN NOT NULL DEFAULT false,
    `unavailable_reason` VARCHAR(255) NULL,
    `unavailable_from` DATE NULL,
    `unavailable_until` DATE NULL,
    `display_order` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `buses_code_key`(`code`),
    UNIQUE INDEX `buses_slug_key`(`slug`),
    UNIQUE INDEX `buses_registration_number_key`(`registration_number`),
    INDEX `buses_is_active_capacity_idx`(`is_active`, `capacity`),
    INDEX `buses_display_order_idx`(`display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(140) NOT NULL,
    `mobile_number` VARCHAR(20) NOT NULL,
    `email` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `customers_mobile_number_idx`(`mobile_number`),
    INDEX `customers_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `booking_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `booking_reference` VARCHAR(40) NOT NULL,
    `customer_id` INTEGER NOT NULL,
    `pickup_location` VARCHAR(255) NOT NULL,
    `destination` VARCHAR(255) NOT NULL,
    `start_date` DATE NOT NULL,
    `return_date` DATE NOT NULL,
    `pickup_time` VARCHAR(20) NOT NULL,
    `passenger_count` INTEGER NOT NULL,
    `trip_category` ENUM('COLLEGE_TOUR', 'SCHOOL_TRIP', 'FAMILY_TRIP', 'CORPORATE_TRAVEL', 'WEDDING', 'PILGRIMAGE', 'TOURISM', 'OTHER') NOT NULL,
    `additional_notes` TEXT NULL,
    `special_requirements` TEXT NULL,
    `status` ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
    `owner_notes` TEXT NULL,
    `rejection_reason` TEXT NULL,
    `whatsapp_opened_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `booking_requests_booking_reference_key`(`booking_reference`),
    INDEX `booking_requests_customer_id_idx`(`customer_id`),
    INDEX `booking_requests_status_idx`(`status`),
    INDEX `booking_requests_start_date_return_date_idx`(`start_date`, `return_date`),
    INDEX `booking_requests_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `booking_request_id` INTEGER NOT NULL,
    `bus_id` INTEGER NOT NULL,
    `assigned_by_admin_id` INTEGER NOT NULL,
    `confirmed_start_date` DATE NOT NULL,
    `confirmed_end_date` DATE NOT NULL,
    `status` ENUM('CONFIRMED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'CONFIRMED',
    `internal_notes` TEXT NULL,
    `confirmed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `cancelled_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bookings_booking_request_id_key`(`booking_request_id`),
    INDEX `bookings_bus_id_status_idx`(`bus_id`, `status`),
    INDEX `bookings_confirmed_start_date_confirmed_end_date_idx`(`confirmed_start_date`, `confirmed_end_date`),
    INDEX `bookings_assigned_by_admin_id_idx`(`assigned_by_admin_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `maintenance` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bus_id` INTEGER NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `notes` TEXT NULL,
    `created_by_admin_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `maintenance_bus_id_idx`(`bus_id`),
    INDEX `maintenance_start_date_end_date_idx`(`start_date`, `end_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `admin_id` INTEGER NULL,
    `booking_request_id` INTEGER NULL,
    `type` ENUM('NEW_ENQUIRY', 'BOOKING_CONFIRMED', 'BOOKING_REJECTED', 'BOOKING_CANCELLED', 'BOOKING_COMPLETED', 'MAINTENANCE_ADDED') NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `message` TEXT NOT NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_is_read_created_at_idx`(`is_read`, `created_at`),
    INDEX `notifications_booking_request_id_idx`(`booking_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `booking_requests` ADD CONSTRAINT `booking_requests_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_booking_request_id_fkey` FOREIGN KEY (`booking_request_id`) REFERENCES `booking_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_bus_id_fkey` FOREIGN KEY (`bus_id`) REFERENCES `buses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_assigned_by_admin_id_fkey` FOREIGN KEY (`assigned_by_admin_id`) REFERENCES `admins`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance` ADD CONSTRAINT `maintenance_bus_id_fkey` FOREIGN KEY (`bus_id`) REFERENCES `buses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance` ADD CONSTRAINT `maintenance_created_by_admin_id_fkey` FOREIGN KEY (`created_by_admin_id`) REFERENCES `admins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_admin_id_fkey` FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_booking_request_id_fkey` FOREIGN KEY (`booking_request_id`) REFERENCES `booking_requests`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
