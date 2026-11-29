-- Migrasi: Pustaka Template Dokumen (SPH & SPK) & Klausul Dinamis
CREATE TABLE IF NOT EXISTS `document_templates` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `nama_template` VARCHAR(150) NOT NULL,
    `jenis` ENUM('sph', 'spk') NOT NULL DEFAULT 'sph',
    `kategori` VARCHAR(80) NOT NULL DEFAULT 'Umum',
    `judul_default` VARCHAR(200) NULL,
    `salam_pembuka` TEXT NULL,
    `ruang_lingkup_fitur` TEXT NULL,
    `timeline_pengerjaan` TEXT NULL,
    `isi_pasal` LONGTEXT NULL,
    `garansi_hari` INT UNSIGNED NOT NULL DEFAULT 30,
    `is_default` TINYINT(1) NOT NULL DEFAULT 0,
    `status` ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_dt_jenis_status` (`jenis`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `document_templates` (`nama_template`, `jenis`, `kategori`, `judul_default`, `salam_pembuka`, `ruang_lingkup_fitur`, `timeline_pengerjaan`, `isi_pasal`, `garansi_hari`, `is_default`, `status`)
SELECT 'Pengembangan Aplikasi Web / ERP', 'sph', 'Pengembangan Sistem', NULL,
'Dengan hormat,\nBersama surat ini kami sampaikan penawaran kerja sama pengembangan sistem untuk {{nama_perusahaan}} (Up. {{penanggung_jawab}}) sesuai kebutuhan proyek {{nama_project}} dengan nilai investasi sebesar {{nilai_penawaran}}.',
'1. Modul Autentikasi & Hak Akses Pengguna (RBAC)\n2. Dashboard Operasional & Pelaporan Real-time\n3. Manajemen Master Data & Transaksi Utama\n4. Ekspor Dokumen PDF Resmi & Integrasi Notifikasi\n5. Pelatihan Penggunaan & Dokumentasi Sistem',
'1. Analisis Kebutuhan & Perancangan Desain (Minggu 1)\n2. Pengembangan Modul Inti & Database (Minggu 2 - 4)\n3. Pengujian Internal & Uji Terima (UAT) (Minggu 5)\n4. Deployment Produksi & Serah Terima (Minggu 6)',
'PASAL 1 — HAK DAN KEWAJIBAN\n1. Pihak Pertama melaksanakan pekerjaan sesuai ruang lingkup yang disepakati bersama {{nama_perusahaan}}.\n2. Masa garansi pemeliharaan bug berlaku selama 30 hari kalender setelah serah terima (BAST).\n3. Penambahan fitur di luar ruang lingkup awal akan diatur melalui addendum terpisah.',
30, 1, 'aktif'
WHERE NOT EXISTS (SELECT 1 FROM `document_templates` WHERE `nama_template` = 'Pengembangan Aplikasi Web / ERP' AND `jenis` = 'sph');

INSERT INTO `document_templates` (`nama_template`, `jenis`, `kategori`, `judul_default`, `salam_pembuka`, `ruang_lingkup_fitur`, `timeline_pengerjaan`, `isi_pasal`, `garansi_hari`, `is_default`, `status`)
SELECT 'SPK Pengembangan Sistem Standar', 'spk', 'Pengembangan Sistem', 'SPK Pengembangan Sistem — {{nama_perusahaan}}',
NULL, NULL, NULL,
'PASAL 1 — RUANG LINGKUP PEKERJAAN\nPIHAK PERTAMA sepakat melaksanakan pekerjaan "{{judul_kontrak}}" untuk PIHAK KEDUA ({{nama_perusahaan}} / {{penanggung_jawab}}) sesuai spesifikasi teknis yang disepakati.\n\nPASAL 2 — JANGKA WAKTU & NILAI KONTRAK\n1. Pekerjaan dilaksanakan mulai {{tanggal_mulai}} sampai dengan {{tanggal_selesai}}.\n2. Total nilai kontrak yang disepakati adalah sebesar {{nilai_kontrak}}.\n\nPASAL 3 — GARANSI & SERAH TERIMA\nPIHAK PERTAMA memberikan masa garansi perbaikan bug selama {{garansi_hari}} hari kalender sejak Berita Acara Serah Terima (BAST) ditandatangani kedua belah pihak.\n\nPASAL 4 — KERAHASIAAN DATA\nKedua belah pihak wajib menjaga kerahasiaan data, kredensial, dan informasi bisnis selama maupun setelah perjanjian ini berakhir.',
30, 1, 'aktif'
WHERE NOT EXISTS (SELECT 1 FROM `document_templates` WHERE `nama_template` = 'SPK Pengembangan Sistem Standar' AND `jenis` = 'spk');

INSERT INTO `document_templates` (`nama_template`, `jenis`, `kategori`, `judul_default`, `salam_pembuka`, `ruang_lingkup_fitur`, `timeline_pengerjaan`, `isi_pasal`, `garansi_hari`, `is_default`, `status`)
SELECT 'Kontrak Maintenance & SLA Bulanan', 'spk', 'Maintenance & SLA', 'Perjanjian Layanan Maintenance & SLA — {{nama_perusahaan}}',
NULL, NULL, NULL,
'PASAL 1 — LAYANAN PEMELIHARAAN (SLA)\nPIHAK PERTAMA menyediakan layanan pemeliharaan sistem, pemantauan server, backup berkala, serta dukungan teknis untuk {{nama_perusahaan}}.\n\nPASAL 2 — PERIODE & BIAYA LAYANAN\n1. Layanan berlaku sejak {{tanggal_mulai}} hingga {{tanggal_selesai}}.\n2. Biaya layanan yang disepakati adalah sebesar {{nilai_kontrak}} sesuai jadwal penagihan yang berlaku.\n\nPASAL 3 — WAKTU RESPON & BATASAN\n1. Gangguan kritis ditangani maksimal 4 jam kerja sejak tiket dilaporkan melalui Portal Klien.\n2. Pengembangan fitur baru di luar cakupan pemeliharaan akan dibuatkan penawaran terpisah.',
30, 0, 'aktif'
WHERE NOT EXISTS (SELECT 1 FROM `document_templates` WHERE `nama_template` = 'Kontrak Maintenance & SLA Bulanan' AND `jenis` = 'spk');
