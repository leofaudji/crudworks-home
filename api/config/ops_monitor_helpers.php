<?php
declare(strict_types=1);

/**
 * Helper terpadu untuk Monitor Operasional (#/ops-monitor):
 * 1. Kesehatan Sistem & Cron
 * 2. Sesi Aktif & Perangkat
 * 3. Watchdog Uptime & SSL Klien
 * 4. Antrean & Pengiriman Gagal (Email, Webhook, Deploy)
 * 5. Penjaga Integritas Keuangan
 */

function opsDirSizeBytes(string $dir): int
{
    if (!is_dir($dir)) {
        return 0;
    }
    $size = 0;
    try {
        $it = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS)
        );
        $count = 0;
        foreach ($it as $file) {
            if ($file->isFile()) {
                $size += $file->getSize();
            }
            if (++$count > 5000) {
                break;
            }
        }
    } catch (\Throwable $e) {
        return 0;
    }
    return $size;
}

function opsGetSystemHealth(Database $db): array
{
    $t0 = microtime(true);
    $dbRow = $db->fetch("SELECT VERSION() AS ver, DATABASE() AS db_name") ?: [];
    $dbLatencyMs = (int)round((microtime(true) - $t0) * 1000);

    $dbSizeMb = 0.0;
    if (!empty($dbRow['db_name'])) {
        $sz = $db->fetch(
            "SELECT ROUND(SUM(data_length + index_length) / 1048576, 2) AS size_mb
             FROM information_schema.TABLES WHERE table_schema = ?",
            [$dbRow['db_name']]
        );
        $dbSizeMb = (float)($sz['size_mb'] ?? 0);
    }

    $redisConnected = false;
    try {
        if (class_exists('RedisManager')) {
            $rm = RedisManager::getInstance();
            $redisConnected = method_exists($rm, 'isConnected') ? $rm->isConnected() : false;
        }
    } catch (\Throwable $e) {
        $redisConnected = false;
    }

    $rootPath = dirname(__DIR__, 2);
    $diskFree = @disk_free_space($rootPath) ?: 0;
    $diskTotal = @disk_total_space($rootPath) ?: 0;
    $uploadsMb = round(opsDirSizeBytes($rootPath . '/uploads') / 1048576, 2);
    $backupsMb = round(opsDirSizeBytes($rootPath . '/backups') / 1048576, 2);

    $requiredExt = ['pdo_mysql', 'openssl', 'mbstring', 'curl', 'fileinfo', 'json'];
    $extensions = [];
    foreach ($requiredExt as $ext) {
        $extensions[$ext] = extension_loaded($ext);
    }

    $recurringDue = (int)($db->fetch(
        "SELECT COUNT(*) AS cnt FROM recurring_invoices WHERE status = 'aktif' AND berikutnya_dibuat_at <= CURDATE()"
    )['cnt'] ?? 0);

    $secOpen = 0;
    try {
        $secOpen = (int)($db->fetch("SELECT COUNT(*) AS cnt FROM security_error_logs WHERE is_resolved = 0")['cnt'] ?? 0);
    } catch (\Throwable $e) {
    }

    $lastMigration = null;
    try {
        $lastMigration = $db->fetch("SELECT filename, executed_at FROM schema_migrations ORDER BY id DESC LIMIT 1");
    } catch (\Throwable $e) {
    }

    return [
        'database' => [
            'status' => !empty($dbRow['ver']) ? 'online' : 'error',
            'version' => $dbRow['ver'] ?? '-',
            'name' => $dbRow['db_name'] ?? '-',
            'latency_ms' => $dbLatencyMs,
            'size_mb' => $dbSizeMb,
        ],
        'redis' => [
            'status' => $redisConnected ? 'connected' : 'fallback_file',
            'label' => $redisConnected ? 'Redis Aktif' : 'Mode Fallback (File/DB)',
        ],
        'storage' => [
            'free_gb' => round($diskFree / 1073741824, 2),
            'total_gb' => round($diskTotal / 1073741824, 2),
            'used_pct' => $diskTotal > 0 ? round((($diskTotal - $diskFree) / $diskTotal) * 100, 1) : 0,
            'uploads_mb' => $uploadsMb,
            'backups_mb' => $backupsMb,
        ],
        'php' => [
            'version' => PHP_VERSION,
            'memory_limit' => ini_get('memory_limit'),
            'max_execution_time' => ini_get('max_execution_time'),
            'extensions' => $extensions,
        ],
        'cron' => [
            'recurring_due_count' => $recurringDue,
            'security_open_count' => $secOpen,
            'last_migration' => $lastMigration,
        ],
    ];
}

function opsGetActiveSessions(Database $db, string $currentSid): array
{
    $rows = $db->fetchAll(
        "SELECT s.id, s.user_id, s.session_id, s.ip_address, s.user_agent, s.is_revoked, s.last_activity, s.created_at,
                u.username, u.nama_lengkap, r.label AS nama_role
         FROM user_sessions s
         LEFT JOIN users u ON s.user_id = u.id
         LEFT JOIN roles r ON u.role_id = r.id
         ORDER BY s.is_revoked ASC, s.last_activity DESC
         LIMIT 100"
    );

    foreach ($rows as &$row) {
        $row['is_current'] = ($currentSid !== '' && hash_equals($currentSid, (string)$row['session_id'])) ? 1 : 0;
        $row['session_mask'] = substr((string)$row['session_id'], 0, 8) . '...' . substr((string)$row['session_id'], -4);
        unset($row['session_id']);
    }
    return $rows;
}

function opsGetWatchdogStatus(Database $db): array
{
    $items = $db->fetchAll(
        "SELECT m.id, m.nama_aset, m.jenis, m.domain_name, m.ip_address,
                m.uptime_status, m.http_status_code, m.response_time_ms,
                m.ssl_valid_until, m.ssl_days_left, m.ssl_issuer, m.last_check_at,
                c.nama_perusahaan AS client_nama, p.app_url
         FROM maintenance_sla m
         LEFT JOIN clients c ON m.client_id = c.id
         LEFT JOIN projects p ON m.project_id = p.id
         WHERE m.status IN ('aktif', 'segera_kadaluwarsa')
           AND ((m.domain_name IS NOT NULL AND m.domain_name != '') OR (p.app_url IS NOT NULL AND p.app_url != ''))
         ORDER BY FIELD(m.uptime_status, 'down', 'warning', 'unknown', 'online'), m.ssl_days_left ASC, m.id DESC"
    );

    $summary = ['total' => count($items), 'online' => 0, 'warning' => 0, 'down' => 0, 'ssl_expiring' => 0];
    foreach ($items as $it) {
        $st = $it['uptime_status'] ?? 'unknown';
        if (isset($summary[$st])) {
            $summary[$st]++;
        }
        if ($it['ssl_days_left'] !== null && (int)$it['ssl_days_left'] <= 14) {
            $summary['ssl_expiring']++;
        }
    }
    return ['summary' => $summary, 'items' => $items];
}

function opsGetOutboxFailures(Database $db): array
{
    $emails = $db->fetchAll(
        "SELECT id, entity_type, entity_id, recipient_email, subject, error_message, created_at
         FROM email_logs WHERE status = 'failed' ORDER BY id DESC LIMIT 40"
    );
    $webhooks = $db->fetchAll(
        "SELECT wl.id, wl.webhook_id, wl.event_name, wl.response_code, wl.response_body, wl.created_at,
                w.nama AS webhook_nama, w.target_url
         FROM webhook_logs wl
         LEFT JOIN webhooks w ON wl.webhook_id = w.id
         WHERE wl.status = 'failed' ORDER BY wl.id DESC LIMIT 40"
    );
    $deploys = $db->fetchAll(
        "SELECT pdl.id, pdl.project_id, pdl.branch, pdl.action_type, pdl.output_log, pdl.created_at,
                p.nama_project AS nama_proyek
         FROM project_deploy_logs pdl
         LEFT JOIN projects p ON pdl.project_id = p.id
         WHERE pdl.status = 'failed' ORDER BY pdl.id DESC LIMIT 30"
    );

    return [
        'summary' => [
            'email_failed' => count($emails),
            'webhook_failed' => count($webhooks),
            'deploy_failed' => count($deploys),
            'total' => count($emails) + count($webhooks) + count($deploys),
        ],
        'emails' => $emails,
        'webhooks' => $webhooks,
        'deploys' => $deploys,
    ];
}

function opsGetFinancialAnomalies(Database $db, bool $includeResolved = true): array
{
    $anomalies = [];

    // 1. Faktur lunas tapi total pembayaran tidak klop (> 0.01)
    $paidMismatch = $db->fetchAll(
        "SELECT i.id, i.nomor_invoice, i.total_tagihan, COALESCE(SUM(p.jumlah_bayar), 0) AS total_bayar, c.nama_perusahaan
         FROM invoices i
         LEFT JOIN payments p ON p.invoice_id = i.id
         LEFT JOIN clients c ON i.client_id = c.id
         WHERE i.status = 'lunas'
         GROUP BY i.id, i.nomor_invoice, i.total_tagihan, c.nama_perusahaan
         HAVING ABS(i.total_tagihan - total_bayar) > 0.01
         LIMIT 50"
    );
    foreach ($paidMismatch as $r) {
        $anomalies[] = [
            'anomaly_key' => 'inv_paid_mismatch_' . $r['id'],
            'kategori' => 'paid_mismatch',
            'tingkat' => 'critical',
            'judul' => 'Selisih Pembayaran Faktur ' . $r['nomor_invoice'],
            'deskripsi' => ($r['nama_perusahaan'] ?? '-') . ' — Total tagihan Rp ' . number_format((float)$r['total_tagihan'], 0, ',', '.') . ', tercatat bayar Rp ' . number_format((float)$r['total_bayar'], 0, ',', '.'),
            'tautan' => '#/invoices',
        ];
    }

    // 2. Faktur terbit tanpa jurnal akuntansi
    $noInvJournal = $db->fetchAll(
        "SELECT i.id, i.nomor_invoice, i.total_tagihan, i.tanggal_invoice
         FROM invoices i
         LEFT JOIN journal_entries j ON j.sumber_tipe = 'invoice' AND j.sumber_id = i.id
         WHERE i.status IN ('dikirim', 'sebagian', 'lunas', 'jatuh_tempo') AND j.id IS NULL
         ORDER BY i.id DESC LIMIT 50"
    );
    foreach ($noInvJournal as $r) {
        $anomalies[] = [
            'anomaly_key' => 'inv_no_journal_' . $r['id'],
            'kategori' => 'missing_journal',
            'tingkat' => 'warning',
            'ref_type' => 'invoice',
            'ref_id' => (int)$r['id'],
            'judul' => 'Faktur ' . $r['nomor_invoice'] . ' Belum Terjurnal',
            'deskripsi' => 'Terbit ' . $r['tanggal_invoice'] . ' senilai Rp ' . number_format((float)$r['total_tagihan'], 0, ',', '.'),
            'tautan' => '#/journals',
        ];
    }

    // 3. Pembayaran masuk tanpa jurnal akuntansi
    $noPayJournal = $db->fetchAll(
        "SELECT p.id, p.nomor_pembayaran, p.jumlah_bayar, p.tanggal_bayar
         FROM payments p
         LEFT JOIN journal_entries j ON j.sumber_tipe = 'payment' AND j.sumber_id = p.id
         WHERE j.id IS NULL
         ORDER BY p.id DESC LIMIT 50"
    );
    foreach ($noPayJournal as $r) {
        $anomalies[] = [
            'anomaly_key' => 'pay_no_journal_' . $r['id'],
            'kategori' => 'missing_journal',
            'tingkat' => 'warning',
            'ref_type' => 'payment',
            'ref_id' => (int)$r['id'],
            'judul' => 'Pembayaran ' . ($r['nomor_pembayaran'] ?: ('#' . $r['id'])) . ' Belum Terjurnal',
            'deskripsi' => 'Tanggal bayar ' . $r['tanggal_bayar'] . ' senilai Rp ' . number_format((float)$r['jumlah_bayar'], 0, ',', '.'),
            'tautan' => '#/payments',
        ];
    }

    // 4. Penawaran dikonversi tanpa tautan faktur valid
    $brokenQuo = $db->fetchAll(
        "SELECT q.id, q.nomor_penawaran, q.total_penawaran
         FROM quotations q
         LEFT JOIN invoices i ON q.converted_invoice_id = i.id
         WHERE q.status = 'dikonversi' AND i.id IS NULL
         LIMIT 30"
    );
    foreach ($brokenQuo as $r) {
        $anomalies[] = [
            'anomaly_key' => 'quo_broken_link_' . $r['id'],
            'kategori' => 'broken_reference',
            'tingkat' => 'warning',
            'judul' => 'Penawaran ' . $r['nomor_penawaran'] . ' Kehilangan Tautan Faktur',
            'deskripsi' => 'Status dikonversi namun faktur tujuan tidak ditemukan.',
            'tautan' => '#/quotations',
        ];
    }

    $resolvedMap = [];
    try {
        $resRows = $db->fetchAll("SELECT anomaly_key, catatan, resolved_at FROM ops_anomaly_resolutions");
        foreach ($resRows as $rr) {
            $resolvedMap[$rr['anomaly_key']] = $rr;
        }
    } catch (\Throwable $e) {
    }

    $openCount = 0;
    $result = [];
    foreach ($anomalies as $item) {
        $res = $resolvedMap[$item['anomaly_key']] ?? null;
        $item['is_resolved'] = $res ? 1 : 0;
        $item['catatan'] = $res['catatan'] ?? null;
        $item['resolved_at'] = $res['resolved_at'] ?? null;
        if (!$res) {
            $openCount++;
        }
        if ($includeResolved || !$res) {
            $result[] = $item;
        }
    }

    return [
        'open_count' => $openCount,
        'total_count' => count($anomalies),
        'items' => $result,
    ];
}
