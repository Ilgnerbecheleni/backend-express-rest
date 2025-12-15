-- AlterTable
ALTER TABLE `device` ADD COLUMN `lastSeenAt` DATETIME(3) NULL,
    ADD COLUMN `online` BOOLEAN NOT NULL DEFAULT false;
