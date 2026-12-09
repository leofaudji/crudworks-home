-- Migrasi: Pengingat Jatuh Tempo Terjadwal & Pelacakan Bukti Potong PPh 23 Faktur
-- Tanggal: 2026-12-09

CREATE TABLE IF NOT EXISTS `due_reminder_logs` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `entity_type` ENUM('invoice', 'maintenance', 'ssl', 'contract') NOT NULL,
    `entity_id` INT UNSIGNED NOT NULL,
    `client_id` INT UNSIGNED NULL,
    `reminder_stage` ENUM('H-7', 'H-3', 'H0', 'H+1') NOT NULL,
    `target_date` DATE NOT NULL,
    `channel` ENUM('system', 'email', 'whatsapp') NOT NULL DEFAULT 'system',
    `recipient` VARCHAR(150) NULL,
    `summary` VARCHAR(255) NOT NULL,
    `sent_by` INT UNSIGNED NULL,
    `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY `uniq_due_reminder` (`entity_type`, `entity_id`, `reminder_stage`, `target_date`),
    INDEX `idx_due_reminder_sent` (`sent_at`),
    INDEX `idx_due_reminder_client` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `invoices` ADD COLUMN `pph23_nominal` DECIMAL(15,2) NOT NULL DEFAULT 0.00 AFTER `pajak_nominal`;
ALTER TABLE `invoices` ADD COLUMN `pph23_bupot_status` ENUM('tidak_ada', 'menunggu', 'diterima') NOT NULL DEFAULT 'tidak_ada' AFTER `pph23_nominal`;
ALTER TABLE `invoices` ADD COLUMN `pph23_bupot_nomor` VARCHAR(100) NULL AFTER `pph23_bupot_status`;
ALTER TABLE `invoices` ADD COLUMN `pph23_bupot_tanggal` DATE NULL AFTER `pph23_bupot_nomor`;
