<?php
declare(strict_types=1);

/**
 * Helper pemeliharaan lanjutan untuk Monitor Operasional (#/ops-monitor):
 * - Ukuran tabel MySQL & pembersihan log lama
 * - Pemindai file orphan uploads/ & retensi backup SQL
 * - Uji cepat konektivitas SMTP, Redis, dan app-git
 * - Pantauan login Portal Klien & blokir IP login_attempts
 */

function opsGetTableSizesAndLogStats(Database $db): array
{
    $dbRow = $db->fetch("SELECT DATABASE() AS db_name") ?: [];
    $dbName = (string)($dbRow['db_name'] ?? '');
    $tables = [];
    if ($dbName !== '') {
        $tables = $db->fetchAll(
            "SELECT TABLE_NAME AS table_name,
                    COALESCE(TABLE_ROWS, 0) AS row_count,
                    ROUND((COALESCE(DATA_LENGTH, 0) + COALESCE(INDEX_LENGTH, 0)) / 1048576, 2) AS size_mb
             FROM information_schema.TABLES
             WHERE TABLE_SCHEMA = ?
             ORDER BY (COALESCE(DATA_LENGTH, 0) + COALESCE(INDEX_LENGTH, 0)) DESC
             LIMIT 10",
            [$dbName]
        );
    }

    $prunable = ['uptime_30d' => 0, 'security_resolved_30d' => 0, 'audit_90d' => 0];
    try {
        $prunable['uptime_30d'] = (int)($db->fetch("SELECT COUNT(*) AS cnt FROM uptime_health_logs WHERE checked_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")['cnt'] ?? 0);
    } catch (\Throwable $e) {
    }
    try {
        $prunable['security_resolved_30d'] = (int)($db->fetch("SELECT COUNT(*) AS cnt FROM security_error_logs WHERE is_resolved = 1 AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")['cnt'] ?? 0);
    } catch (\Throwable $e) {
    }
    try {
        $prunable['audit_90d'] = (int)($db->fetch("SELECT COUNT(*) AS cnt FROM audit_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)")['cnt'] ?? 0);
    } catch (\Throwable $e) {
    }

    return ['tables' => $tables, 'prunable' => $prunable];
}

function opsPruneLogs(Database $db, string $target): int
{
    return match ($target) {
        'uptime_30d' => (int)$db->execute("DELETE FROM uptime_health_logs WHERE checked_at < DATE_SUB(NOW(), INTERVAL 30 DAY)"),
        'security_resolved_30d' => (int)$db->execute("DELETE FROM security_error_logs WHERE is_resolved = 1 AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)"),
        'audit_90d' => (int)$db->execute("DELETE FROM audit_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)"),
        default => 0,
    };
}

function opsGetStorageAndOrphans(Database $db): array
{
    $root = dirname(__DIR__, 2);
    $backupsDir = $root . DIRECTORY_SEPARATOR . 'backups';
    $backups = [];
    if (is_dir($backupsDir)) {
        foreach (glob($backupsDir . DIRECTORY_SEPARATOR . '*.{sql,zip}', GLOB_BRACE) ?: [] as $f) {
            if (!is_file($f)) continue;
            $backups[] = [
                'filename' => basename($f),
                'size_mb' => round(filesize($f) / 1048576, 2),
                'mtime' => date('Y-m-d H:i:s', filemtime($f) ?: time()),
                'ts' => filemtime($f) ?: 0,
            ];
        }
        usort($backups, static fn($a, $b) => $b['ts'] <=> $a['ts']);
    }

    // Kumpulkan seluruh path file yang masih direferensikan di database
    $used = [];
    $collect = static function ($val) use (&$used): void {
        $s = trim((string)$val);
        if ($s !== '') {
            $used[basename($s)] = true;
        }
    };

    try {
        foreach ($db->fetchAll("SELECT bukti_transfer FROM payments WHERE bukti_transfer IS NOT NULL AND bukti_transfer != ''") as $r) {
            $collect($r['bukti_transfer']);
        }
        foreach ($db->fetchAll("SELECT bukti_lampiran FROM expenses WHERE bukti_lampiran IS NOT NULL AND bukti_lampiran != ''") as $r) {
            $collect($r['bukti_lampiran']);
        }
        foreach ($db->fetchAll("SELECT lampiran_json FROM client_tickets WHERE lampiran_json IS NOT NULL AND lampiran_json != ''") as $r) {
            $arr = json_decode((string)$r['lampiran_json'], true);
            if (is_array($arr)) {
                foreach ($arr as $it) $collect(is_array($it) ? ($it['url'] ?? ($it['path'] ?? '')) : $it);
            }
        }
        foreach ($db->fetchAll("SELECT nilai FROM app_settings WHERE kunci = 'company_logo'") as $r) {
            $collect($r['nilai']);
        }
    } catch (\Throwable $e) {
    }

    $uploadsDir = $root . DIRECTORY_SEPARATOR . 'uploads';
    $orphans = [];
    if (is_dir($uploadsDir)) {
        try {
            $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($uploadsDir, FilesystemIterator::SKIP_DOTS));
            foreach ($it as $file) {
                if (!$file->isFile()) continue;
                $name = $file->getFilename();
                if ($name === '.htaccess' || $name === 'index.html') continue;
                $rel = str_replace(['\\', $root . '/'], ['/', ''], str_replace('\\', '/', $file->getPathname()));
                if (!isset($used[$name])) {
                    $orphans[] = [
                        'path' => ltrim($rel, '/'),
                        'filename' => $name,
                        'size_kb' => round($file->getSize() / 1024, 1),
                        'mtime' => date('Y-m-d H:i:s', $file->getMTime()),
                    ];
                }
                if (count($orphans) >= 100) break;
            }
        } catch (\Throwable $e) {
        }
    }

    return ['backups' => $backups, 'orphans' => $orphans];
}

function opsPruneBackupsKeepLatest(int $keep = 10): int
{
    $keep = max(1, min(50, $keep));
    $backupsDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'backups';
    if (!is_dir($backupsDir)) return 0;

    $files = glob($backupsDir . DIRECTORY_SEPARATOR . '*.{sql,zip}', GLOB_BRACE) ?: [];
    usort($files, static fn($a, $b) => (filemtime($b) ?: 0) <=> (filemtime($a) ?: 0));

    $deleted = 0;
    foreach (array_slice($files, $keep) as $oldFile) {
        if (is_file($oldFile) && @unlink($oldFile)) {
            $deleted++;
        }
    }
    return $deleted;
}

function opsDeleteOrphanUploads(array $relPaths): int
{
    $root = realpath(dirname(__DIR__, 2));
    $uploadsRoot = $root ? realpath($root . DIRECTORY_SEPARATOR . 'uploads') : false;
    if (!$uploadsRoot) return 0;

    $deleted = 0;
    foreach ($relPaths as $rel) {
        $clean = ltrim(str_replace(['..', '\\'], ['', '/'], (string)$rel), '/');
        if (!str_starts_with($clean, 'uploads/')) continue;
        $target = realpath($root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean));
        if ($target && str_starts_with($target, $uploadsRoot . DIRECTORY_SEPARATOR) && is_file($target)) {
            $base = basename($target);
            if ($base !== '.htaccess' && $base !== 'index.html' && @unlink($target)) {
                $deleted++;
            }
        }
    }
    return $deleted;
}

function opsTestConnectivity(Database $db, string $service): array
{
    if ($service === 'redis') {
        $rm = RedisManager::getInstance();
        return [
            'service' => 'redis',
            'ok' => $rm->isConnected(),
            'detail' => $rm->isConnected() ? 'Redis terhubung (' . $rm->getMode() . ')' : ('Mode fallback: ' . ($rm->getLastError() ?: 'Redis tidak aktif')),
        ];
    }

    if ($service === 'app_git') {
        $path = defined('APP_GIT_PATH') ? APP_GIT_PATH : '';
        $exists = $path !== '' && is_dir($path);
        return [
            'service' => 'app_git',
            'ok' => $exists,
            'detail' => $exists ? "Direktori app-git ditemukan ({$path})" : "Direktori app-git tidak ditemukan ({$path})",
        ];
    }

    if ($service === 'smtp') {
        $rows = $db->fetchAll("SELECT kunci, nilai FROM app_settings WHERE kunci IN ('smtp_host','smtp_port','smtp_encryption')");
        $cfg = [];
        foreach ($rows as $r) $cfg[$r['kunci']] = $r['nilai'];
        $host = trim((string)($cfg['smtp_host'] ?? ''));
        $port = (int)($cfg['smtp_port'] ?? 587) ?: 587;
        $enc = strtolower(trim((string)($cfg['smtp_encryption'] ?? 'tls')));
        if ($host === '') {
            return ['service' => 'smtp', 'ok' => false, 'detail' => 'SMTP Host belum dikonfigurasi'];
        }
        $t0 = microtime(true);
        $remote = ($enc === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
        $errno = 0;
        $errstr = '';
        $fp = @stream_socket_client($remote, $errno, $errstr, 5);
        $ms = (int)round((microtime(true) - $t0) * 1000);
        if (!$fp) {
            return ['service' => 'smtp', 'ok' => false, 'detail' => "Gagal terhubung ke {$host}:{$port} ({$errstr})"];
        }
        $greet = trim((string)@fgets($fp, 256));
        @fclose($fp);
        return ['service' => 'smtp', 'ok' => str_starts_with($greet, '220'), 'detail' => "Terhubung ke {$host}:{$port} ({$ms} ms) — {$greet}"];
    }

    return ['service' => $service, 'ok' => false, 'detail' => 'Layanan tidak dikenal'];
}

function opsGetPortalLoginsAndLockouts(Database $db): array
{
    $portalLogins = $db->fetchAll(
        "SELECT id, kode_klien, nama_perusahaan, email, portal_last_login_at
         FROM clients
         WHERE portal_last_login_at IS NOT NULL
         ORDER BY portal_last_login_at DESC
         LIMIT 15"
    );

    $lockouts = [];
    try {
        $lockouts = $db->fetchAll(
            "SELECT ip_address, COUNT(*) AS attempts, MAX(attempted_at) AS last_attempt,
                    GROUP_CONCAT(DISTINCT username ORDER BY username SEPARATOR ', ') AS usernames
             FROM login_attempts
             WHERE attempted_at >= DATE_SUB(NOW(), INTERVAL 30 MINUTE)
             GROUP BY ip_address
             ORDER BY attempts DESC, last_attempt DESC
             LIMIT 30"
        );
    } catch (\Throwable $e) {
    }

    return ['portal_logins' => $portalLogins, 'lockouts' => $lockouts];
}
