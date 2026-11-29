-- Migrasi: Dukungan CC Email Klien & Pelacakan Kunjungan Portal (Invoices & Quotations)
ALTER TABLE `clients` ADD COLUMN `cc_email` VARCHAR(255) NULL AFTER `email`;
ALTER TABLE `invoices` ADD COLUMN `last_viewed_at` DATETIME NULL;
ALTER TABLE `invoices` ADD COLUMN `view_count` INT UNSIGNED NOT NULL DEFAULT 0;
ALTER TABLE `quotations` ADD COLUMN `last_viewed_at` DATETIME NULL;
ALTER TABLE `quotations` ADD COLUMN `view_count` INT UNSIGNED NOT NULL DEFAULT 0;
