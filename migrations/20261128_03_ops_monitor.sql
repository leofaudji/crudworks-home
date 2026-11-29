-- Migrasi Monitor Operasional: Tabel Resolusi Anomali Integritas Keuangan
CREATE TABLE IF NOT EXISTS `ops_anomaly_resolutions` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `anomaly_key` VARCHAR(120) NOT NULL UNIQUE,
    `kategori` VARCHAR(40) NOT NULL,
    `catatan` VARCHAR(255) NULL,
    `resolved_by` INT UNSIGNED NULL,
    `resolved_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_oar_kategori` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
