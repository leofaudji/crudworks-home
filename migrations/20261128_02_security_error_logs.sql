-- Migrasi: Log Terpusat Error Aplikasi & Insiden Keamanan
CREATE TABLE IF NOT EXISTS `security_error_logs` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `kategori` ENUM('app_error', 'brute_force', 'security_violation') NOT NULL DEFAULT 'app_error',
    `tingkat` ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'warning',
    `endpoint` VARCHAR(150) NOT NULL DEFAULT '',
    `pesan` VARCHAR(255) NOT NULL,
    `detail_teknis` TEXT NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_id` INT UNSIGNED NULL,
    `user_agent` VARCHAR(255) NULL,
    `is_resolved` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_sel_kat_lvl_time` (`kategori`, `tingkat`, `created_at`),
    INDEX `idx_sel_resolved_time` (`is_resolved`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
