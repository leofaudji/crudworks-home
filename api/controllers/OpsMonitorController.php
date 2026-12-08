<?php
declare(strict_types=1);

// OpsMonitorController.php — Monitor Operasional Terpadu (#/ops-monitor)
authCheck();
checkPermission('audit.view');
require_once __DIR__ . '/../config/ops_monitor_helpers.php';
require_once __DIR__ . '/../config/ops_maintenance_helpers.php';
require_once __DIR__ . '/../config/accounting_helpers.php';
require_once __DIR__ . '/../config/vault_helpers.php';
require_once __DIR__ . '/../config/enterprise_helpers.php';

$db = Database::getInstance();
$currentSid = session_id() ?: '';

if ($method === 'GET') {
    $tab = trim((string)($params['tab'] ?? 'overview'));
    switch ($tab) {
        case 'health':
            successResponse(opsGetSystemHealth($db));
            break;
        case 'sessions':
            successResponse(['items' => opsGetActiveSessions($db, $currentSid)]);
            break;
        case 'watchdog':
            successResponse(opsGetWatchdogStatus($db));
            break;
        case 'outbox':
            successResponse(opsGetOutboxFailures($db));
            break;
        case 'integrity':
            successResponse(opsGetFinancialAnomalies($db, true));
            break;
        case 'overview':
        default:
            $health = opsGetSystemHealth($db);
            $health['db_tables'] = opsGetTableSizesAndLogStats($db);
            $health['storage_detail'] = opsGetStorageAndOrphans($db);
            $sessions = opsGetActiveSessions($db, $currentSid);
            $portalSecurity = opsGetPortalLoginsAndLockouts($db);
            $watchdog = opsGetWatchdogStatus($db);
            $outbox = opsGetOutboxFailures($db);
            $integrity = opsGetFinancialAnomalies($db, true);

            $activeSessionsCount = count(array_filter($sessions, static fn($s) => (int)$s['is_revoked'] === 0));
            successResponse([
                'health' => $health,
                'sessions' => $sessions,
                'portal_security' => $portalSecurity,
                'watchdog' => $watchdog,
                'outbox' => $outbox,
                'integrity' => $integrity,
                'kpi' => [
                    'active_sessions' => $activeSessionsCount,
                    'watchdog_issues' => ($watchdog['summary']['down'] ?? 0) + ($watchdog['summary']['ssl_expiring'] ?? 0),
                    'outbox_failed' => $outbox['summary']['total'] ?? 0,
                    'integrity_open' => $integrity['open_count'] ?? 0,
                    'recurring_due' => $health['cron']['recurring_due_count'] ?? 0,
                ],
            ]);
            break;
    }
}

if ($method === 'POST') {
    // 1. Cabut satu sesi aktif
    if ($id === 'sessions' && $action === 'revoke') {
        $sessId = (int)($params['session_row_id'] ?? 0);
        if ($sessId <= 0) {
            errorResponse('ID sesi tidak valid', 422);
        }
        $row = $db->fetch("SELECT id, session_id, user_id FROM user_sessions WHERE id = ? LIMIT 1", [$sessId]);
        if (!$row) {
            errorResponse('Sesi tidak ditemukan', 404);
        }
        if ($currentSid !== '' && hash_equals($currentSid, (string)$row['session_id'])) {
            errorResponse('Tidak dapat mencabut sesi Anda yang sedang aktif digunakan saat ini.', 422);
        }
        $db->execute("UPDATE user_sessions SET is_revoked = 1 WHERE id = ?", [$sessId]);
        logActivity('ops_monitor.revoke_session', 'user_sessions', $sessId);
        successResponse(null, 'Sesi pengguna berhasil dicabut');
    }

    // 2. Cabut semua sesi lain
    if ($id === 'sessions' && $action === 'revoke-others') {
        $db->execute(
            "UPDATE user_sessions SET is_revoked = 1 WHERE is_revoked = 0 AND session_id != ?",
            [$currentSid]
        );
        logActivity('ops_monitor.revoke_all_other_sessions', 'user_sessions', 0);
        successResponse(null, 'Seluruh sesi perangkat lain berhasil dicabut');
    }

    // 3. Pindai Watchdog Uptime & SSL
    if ($id === 'watchdog' && $action === 'scan') {
        $targetId = (int)($params['sla_id'] ?? 0);
        $whereSql = $targetId > 0
            ? "m.id = ? AND ((m.domain_name IS NOT NULL AND m.domain_name != '') OR (p.app_url IS NOT NULL AND p.app_url != ''))"
            : "m.status IN ('aktif', 'segera_kadaluwarsa') AND ((m.domain_name IS NOT NULL AND m.domain_name != '') OR (p.app_url IS NOT NULL AND p.app_url != ''))";
        $bind = $targetId > 0 ? [$targetId] : [];
        $targets = $db->fetchAll(
            "SELECT m.id, m.domain_name, m.ip_address, p.app_url
             FROM maintenance_sla m
             LEFT JOIN projects p ON m.project_id = p.id
             WHERE {$whereSql}
             LIMIT 25",
            $bind
        );

        $checked = 0;
        foreach ($targets as $t) {
            $rawUrl = !empty($t['domain_name']) ? $t['domain_name'] : (!empty($t['app_url']) ? $t['app_url'] : $t['ip_address']);
            if (!$rawUrl) {
                continue;
            }
            $check = checkUptimeAndSsl((string)$rawUrl);
            $db->execute(
                "UPDATE maintenance_sla
                 SET last_check_at = NOW(), http_status_code = ?, response_time_ms = ?,
                     uptime_status = ?, ssl_valid_until = ?, ssl_days_left = ?, ssl_issuer = ?
                 WHERE id = ?",
                [
                    $check['http_code'] ?: null,
                    $check['response_time_ms'] ?: null,
                    $check['uptime_status'],
                    $check['ssl_valid_until'],
                    $check['ssl_days_left'],
                    $check['ssl_issuer'],
                    $t['id'],
                ]
            );
            $checked++;
        }
        logActivity('ops_monitor.watchdog_scan', 'maintenance_sla', $targetId);
        successResponse(['checked' => $checked], "Pemindaian uptime & SSL selesai ({$checked} target)");
    }

    // 4. Retry Webhook Gagal
    if ($id === 'outbox' && $action === 'retry-webhook') {
        $logId = (int)($params['log_id'] ?? 0);
        $wl = $db->fetch(
            "SELECT wl.*, w.target_url, w.secret, w.is_active
             FROM webhook_logs wl
             JOIN webhooks w ON wl.webhook_id = w.id
             WHERE wl.id = ? LIMIT 1",
            [$logId]
        );
        if (!$wl) {
            errorResponse('Log webhook tidak ditemukan', 404);
        }
        $payload = json_decode((string)$wl['payload_json'], true);
        if (!is_array($payload)) {
            $payload = ['retry_from_log_id' => $logId];
        }
        dispatchWebhook((string)$wl['event_name'], $payload);
        logActivity('ops_monitor.retry_webhook', 'webhook_logs', $logId);
        successResponse(null, 'Webhook berhasil dikirim ulang ke antrean');
    }

    // 5. Tandai Selesai / Buka Kembali Anomali Keuangan
    if ($id === 'integrity' && $action === 'toggle-resolve') {
        $key = trim((string)($params['anomaly_key'] ?? ''));
        $kategori = trim((string)($params['kategori'] ?? 'general'));
        $catatan = trim((string)($params['catatan'] ?? ''));
        if ($key === '') {
            errorResponse('Kunci anomali wajib diisi', 422);
        }
        $existing = $db->fetch("SELECT id FROM ops_anomaly_resolutions WHERE anomaly_key = ? LIMIT 1", [$key]);
        if ($existing) {
            $db->execute("DELETE FROM ops_anomaly_resolutions WHERE id = ?", [$existing['id']]);
            successResponse(['is_resolved' => 0], 'Anomali dibuka kembali untuk ditinjau');
        } else {
            $uid = (int)($_SESSION['user_id'] ?? 0);
            $db->execute(
                "INSERT INTO ops_anomaly_resolutions (anomaly_key, kategori, catatan, resolved_by, resolved_at)
                 VALUES (?, ?, ?, ?, NOW())",
                [$key, $kategori, $catatan ?: 'Ditinjau oleh administrator', $uid ?: null]
            );
            logActivity('ops_monitor.resolve_anomaly', 'ops_anomaly_resolutions', 0);
            successResponse(['is_resolved' => 1], 'Anomali ditandai sudah ditinjau');
        }
    }

    // 6. Auto-Heal Jurnal Faktur / Pembayaran
    if ($id === 'integrity' && $action === 'auto-journal') {
        $refType = trim((string)($params['ref_type'] ?? ''));
        $refId = (int)($params['ref_id'] ?? 0);
        if ($refId <= 0 || !in_array($refType, ['invoice', 'payment'], true)) {
            errorResponse('Target jurnal tidak valid', 422);
        }
        if ($refType === 'invoice') {
            postJournalForInvoice($refId);
        } else {
            postJournalForPayment($refId);
        }
        logActivity('ops_monitor.auto_journal', 'journal_entries', $refId, null, ['ref_type' => $refType]);
        successResponse(null, 'Jurnal akuntansi otomatis berhasil dibuat');
    }

    // 7. Uji Koneksi Cepat (SMTP, Redis, app-git)
    if ($id === 'health' && $action === 'test-connection') {
        $service = trim((string)($params['service'] ?? ''));
        successResponse(opsTestConnectivity($db, $service));
    }

    // 8. Pembersihan Log Lama (Retensi)
    if ($id === 'health' && $action === 'prune-logs') {
        $target = trim((string)($params['target'] ?? ''));
        $deleted = opsPruneLogs($db, $target);
        logActivity('ops_monitor.prune_logs', 'audit_logs', 0, null, ['target' => $target, 'deleted' => $deleted]);
        successResponse(['deleted' => $deleted], "Pembersihan selesai ({$deleted} baris dihapus)");
    }

    // 9. Retensi Backup & Hapus Orphan Uploads
    if ($id === 'storage' && $action === 'prune-backups') {
        $keep = (int)($params['keep'] ?? 10);
        $deleted = opsPruneBackupsKeepLatest($keep);
        logActivity('ops_monitor.prune_backups', 'backups', 0, null, ['keep' => $keep, 'deleted' => $deleted]);
        successResponse(['deleted' => $deleted], "{$deleted} arsip backup lama berhasil dihapus");
    }

    if ($id === 'storage' && $action === 'clean-orphans') {
        $paths = is_array($params['paths'] ?? null) ? $params['paths'] : [];
        $deleted = opsDeleteOrphanUploads($paths);
        logActivity('ops_monitor.clean_orphans', 'uploads', 0, null, ['deleted' => $deleted]);
        successResponse(['deleted' => $deleted], "{$deleted} file yatim di folder uploads berhasil dibersihkan");
    }

    // 10. Buka Blokir IP pada login_attempts
    if ($id === 'sessions' && $action === 'unlock-ip') {
        $ip = trim((string)($params['ip_address'] ?? ''));
        if ($ip === '') {
            errorResponse('Alamat IP wajib diisi', 422);
        }
        $db->execute("DELETE FROM login_attempts WHERE ip_address = ?", [$ip]);
        logActivity('ops_monitor.unlock_ip', 'login_attempts', 0, null, ['ip' => $ip]);
        successResponse(null, "Blokir percobaan login untuk IP {$ip} berhasil dibuka");
    }

    errorResponse('Aksi monitor operasional tidak ditemukan', 404);
}

errorResponse('Metode tidak didukung', 405);
