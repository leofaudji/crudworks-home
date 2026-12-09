-- Migrasi: Revisi Berversi Surat Penawaran (SPH)
-- Tanggal: 2026-12-09

ALTER TABLE `quotations` ADD COLUMN `parent_quotation_id` INT UNSIGNED NULL AFTER `id`;
ALTER TABLE `quotations` ADD COLUMN `revision_no` SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER `nomor_penawaran`;
ALTER TABLE `quotations` ADD INDEX `idx_quo_parent` (`parent_quotation_id`);
