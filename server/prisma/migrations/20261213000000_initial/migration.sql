-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserPreference` (
    `id` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `compact` BOOLEAN NOT NULL DEFAULT false,
    `preferredTheme` VARCHAR(20) NOT NULL DEFAULT 'light',
    `preferredTimeRange` INTEGER NOT NULL DEFAULT 7,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `UserPreference_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SolarPlant` (
    `id` VARCHAR(36) NOT NULL,
    `plantCode` VARCHAR(40) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `location` VARCHAR(150) NOT NULL,
    `latitude` DECIMAL(10, 7) NULL,
    `longitude` DECIMAL(10, 7) NULL,
    `capacityMWp` DECIMAL(12, 4) NOT NULL,
    `commissionedDate` DATE NULL,
    `status` ENUM('OPERATIONAL', 'MAINTENANCE', 'OFFLINE', 'UNDER_CONSTRUCTION') NOT NULL DEFAULT 'OPERATIONAL',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SolarPlant_plantCode_key`(`plantCode`),
    INDEX `SolarPlant_status_name_idx`(`status`, `name`),
    INDEX `SolarPlant_location_idx`(`location`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Asset` (
    `id` VARCHAR(36) NOT NULL,
    `plantId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `serialNumber` VARCHAR(100) NOT NULL,
    `type` ENUM('SOLAR_PANEL', 'INVERTER', 'BATTERY_STORAGE', 'MONITORING_DEVICE', 'TRANSFORMER', 'ENERGY_METER') NOT NULL,
    `status` ENUM('OPERATIONAL', 'UNDER_MAINTENANCE', 'FAULTY', 'OFFLINE') NOT NULL DEFAULT 'OPERATIONAL',
    `location` VARCHAR(150) NOT NULL,
    `installationDate` DATE NULL,
    `manufacturer` VARCHAR(100) NOT NULL,
    `model` VARCHAR(100) NOT NULL,
    `specifications` TEXT NOT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `lastActivity` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Asset_serialNumber_key`(`serialNumber`),
    INDEX `Asset_plantId_type_status_idx`(`plantId`, `type`, `status`),
    INDEX `Asset_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EnergyReading` (
    `id` VARCHAR(36) NOT NULL,
    `plantId` VARCHAR(36) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL,
    `powerMW` DECIMAL(12, 5) NOT NULL,
    `consumptionMW` DECIMAL(12, 5) NOT NULL,
    `intervalMinutes` INTEGER NOT NULL DEFAULT 60,
    `irradiance` DECIMAL(9, 3) NULL,
    `moduleTemperature` DECIMAL(7, 3) NULL,
    `source` VARCHAR(30) NOT NULL DEFAULT 'SIMULATED',

    INDEX `EnergyReading_timestamp_idx`(`timestamp`),
    UNIQUE INDEX `EnergyReading_plantId_timestamp_key`(`plantId`, `timestamp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MaintenanceLog` (
    `id` VARCHAR(36) NOT NULL,
    `plantId` VARCHAR(36) NOT NULL,
    `assetId` VARCHAR(36) NULL,
    `title` VARCHAR(180) NOT NULL,
    `type` ENUM('PREVENTIVE', 'CORRECTIVE', 'INSPECTION') NOT NULL,
    `technician` VARCHAR(120) NOT NULL,
    `scheduledDate` DATETIME(3) NOT NULL,
    `completedDate` DATETIME(3) NULL,
    `status` ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `notes` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MaintenanceLog_plantId_status_type_idx`(`plantId`, `status`, `type`),
    INDEX `MaintenanceLog_assetId_idx`(`assetId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Alert` (
    `id` VARCHAR(36) NOT NULL,
    `plantId` VARCHAR(36) NOT NULL,
    `assetId` VARCHAR(36) NULL,
    `title` VARCHAR(180) NOT NULL,
    `description` TEXT NOT NULL,
    `severity` ENUM('INFO', 'WARNING', 'CRITICAL') NOT NULL,
    `status` ENUM('OPEN', 'ACKNOWLEDGED', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    `acknowledgedAt` DATETIME(3) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Alert_plantId_status_severity_idx`(`plantId`, `status`, `severity`),
    INDEX `Alert_assetId_idx`(`assetId`),
    INDEX `Alert_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `UserPreference` ADD CONSTRAINT `UserPreference_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_plantId_fkey` FOREIGN KEY (`plantId`) REFERENCES `SolarPlant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EnergyReading` ADD CONSTRAINT `EnergyReading_plantId_fkey` FOREIGN KEY (`plantId`) REFERENCES `SolarPlant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MaintenanceLog` ADD CONSTRAINT `MaintenanceLog_plantId_fkey` FOREIGN KEY (`plantId`) REFERENCES `SolarPlant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MaintenanceLog` ADD CONSTRAINT `MaintenanceLog_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Alert` ADD CONSTRAINT `Alert_plantId_fkey` FOREIGN KEY (`plantId`) REFERENCES `SolarPlant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Alert` ADD CONSTRAINT `Alert_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `Asset`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
