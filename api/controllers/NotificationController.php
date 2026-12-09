<?php
declare(strict_types=1);

// NotificationController.php — Pusat Notifikasi In-App
authCheck();
$db = Database::getInstance();

if ($method === 'GET' && $id === 'due-reminders') {
    checkPermission(['invoice.view', 'maintenance.view', 'audit.view']);
    require_once __DIR__ . '/../config/reminder_helpers.php';
    $pending = scanDueReminderCandidates($db);
    $logs = [];
    try {
        $logs = $db->fetchAll(
            "SELECT id, entity_type, entity_id, reminder_stage, target_date, channel, recipient, summary, sent_at
             FROM due_reminder_logs
             ORDER BY id DESC
             LIMIT 30"
        );
    } catch (\Throwable $e) {
    }
    successResponse(['pending' => $pending, 'recent_logs' => $logs]);
}

if ($method === 'POST' && $id === 'run-due-reminders') {
    checkPermission(['invoice.edit', 'maintenance.manage', 'settings.edit']);
    require_once __DIR__ . '/../config/smtp_helpers.php';
    require_once __DIR__ . '/../config/reminder_helpers.php';
    $userId = (int)($_SESSION['user_id'] ?? 0) ?: null;
    $res = runScheduledDueReminders($db, $userId);
    logActivity('due_reminders.run', 'due_reminder_logs', 0, null, ['sent' => $res['sent']]);
    successResponse($res, $res['sent'] > 0 ? "{$res['sent']} pengingat jatuh tempo diproses & dicatat" : 'Tidak ada pengingat baru yang perlu dikirim');
}

if ($method === 'GET') {
    $limit = max(5, min(50, (int)($params['limit'] ?? 20)));
    $items = $db->fetchAll(
        "SELECT id, judul, pesan, tautan, tipe, is_read, created_at
         FROM notifications
         ORDER BY is_read ASC, id DESC
         LIMIT {$limit}"
    );
    $unread = (int)($db->fetch("SELECT COUNT(*) as cnt FROM notifications WHERE is_read = 0")['cnt'] ?? 0);

    // Sertakan log keamanan & error yang belum ditangani untuk pengguna dengan izin audit.view
    $session = authCheck();
    $roleId = (int)($session['role_id'] ?? 0);
    $canAudit = ($roleId === 1);
    if (!$canAudit) {
        $perms = array_column(getUserPermissions($roleId), 'kode');
        $canAudit = in_array('audit.view', $perms, true);
    }

    if ($canAudit) {
        try {
            $secUnread = (int)($db->fetch("SELECT COUNT(*) as cnt FROM security_error_logs WHERE is_resolved = 0")['cnt'] ?? 0);
            if ($secUnread > 0) {
                $secRows = $db->fetchAll(
                    "SELECT id, kategori, tingkat, endpoint, pesan, created_at
                     FROM security_error_logs
                     WHERE is_resolved = 0
                     ORDER BY id DESC
                     LIMIT 5"
                );
                $katLabels = [
                    'app_error' => 'Error Aplikasi',
                    'brute_force' => 'Peringatan Brute Force',
                    'security_violation' => 'Pelanggaran Keamanan'
                ];
                $secItems = [];
                foreach ($secRows as $sr) {
                    $secItems[] = [
                        'id' => 'sec_' . $sr['id'],
                        'judul' => ($katLabels[$sr['kategori']] ?? 'Keamanan') . ' (' . strtoupper((string)$sr['tingkat']) . ')',
                        'pesan' => ($sr['endpoint'] ? '[' . $sr['endpoint'] . '] ' : '') . $sr['pesan'],
                        'tautan' => '#/security-logs',
                        'tipe' => $sr['tingkat'] === 'info' ? 'info' : ($sr['tingkat'] === 'warning' ? 'warning' : 'danger'),
                        'is_read' => 0,
                        'created_at' => $sr['created_at']
                    ];
                }
                $items = array_slice(array_merge($secItems, $items), 0, $limit);
                $unread += $secUnread;
            }
        } catch (\Throwable $e) {
            // Abaikan jika tabel security_error_logs belum tersedia
        }

        // Sertakan peringatan Monitor Operasional (Watchdog Down/SSL, Outbox Gagal, Anomali Keuangan)
        try {
            $opsAlerts = [];
            $downCount = (int)($db->fetch(
                "SELECT COUNT(*) AS cnt FROM maintenance_sla
                 WHERE status IN ('aktif', 'segera_kadaluwarsa')
                   AND (uptime_status = 'down' OR (ssl_days_left IS NOT NULL AND ssl_days_left <= 14))"
            )['cnt'] ?? 0);
            if ($downCount > 0) {
                $opsAlerts[] = [
                    'id' => 'ops_watchdog',
                    'judul' => 'Watchdog Uptime & SSL',
                    'pesan' => "{$downCount} domain/layanan klien terdeteksi down atau SSL akan kadaluwarsa (<= 14 hari).",
                    'tautan' => '#/ops-monitor?tab=watchdog',
                    'tipe' => 'danger',
                    'is_read' => 0,
                    'created_at' => date('Y-m-d H:i:s'),
                ];
            }

            $outboxFail = (int)($db->fetch("SELECT COUNT(*) AS cnt FROM email_logs WHERE status = 'failed' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)")['cnt'] ?? 0)
                + (int)($db->fetch("SELECT COUNT(*) AS cnt FROM webhook_logs WHERE status = 'failed' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)")['cnt'] ?? 0);
            if ($outboxFail > 0) {
                $opsAlerts[] = [
                    'id' => 'ops_outbox',
                    'judul' => 'Pengiriman Email/Webhook Gagal',
                    'pesan' => "{$outboxFail} pengiriman gagal dalam 7 hari terakhir perlu ditinjau atau dikirim ulang.",
                    'tautan' => '#/ops-monitor?tab=outbox',
                    'tipe' => 'warning',
                    'is_read' => 0,
                    'created_at' => date('Y-m-d H:i:s'),
                ];
            }

            require_once __DIR__ . '/../config/ops_monitor_helpers.php';
            $anom = opsGetFinancialAnomalies($db, false);
            $anomOpen = (int)($anom['open_count'] ?? 0);
            if ($anomOpen > 0) {
                $opsAlerts[] = [
                    'id' => 'ops_integrity',
                    'judul' => 'Penjaga Integritas Keuangan',
                    'pesan' => "{$anomOpen} anomali transaksi/jurnal ditemukan dan belum ditinjau.",
                    'tautan' => '#/ops-monitor?tab=integrity',
                    'tipe' => 'warning',
                    'is_read' => 0,
                    'created_at' => date('Y-m-d H:i:s'),
                ];
            }

            if ($opsAlerts) {
                $items = array_slice(array_merge($opsAlerts, $items), 0, $limit);
                $unread += count($opsAlerts);
            }
        } catch (\Throwable $e) {
            // Abaikan jika modul ops monitor belum siap
        }
    }

    successResponse([
        'items' => $items,
        'unread_count' => $unread,
    ]);
}

if ($method === 'POST' && $id === 'read') {
    if (!empty($params['all'])) {
        $db->execute("UPDATE notifications SET is_read = 1 WHERE is_read = 0");
        successResponse(null, 'Semua notifikasi ditandai sudah dibaca');
    }
    $rawId = (string)($params['id'] ?? '');
    if (str_starts_with($rawId, 'sec_')) {
        successResponse(null, 'Silakan tinjau pada menu Log Keamanan & Error');
    }
    if (str_starts_with($rawId, 'ops_')) {
        successResponse(null, 'Silakan tinjau pada menu Monitor Operasional');
    }
    $notifId = (int)$rawId;
    if ($notifId > 0) {
        $db->execute("UPDATE notifications SET is_read = 1 WHERE id = ?", [$notifId]);
        successResponse(null, 'Notifikasi ditandai sudah dibaca');
    }
    errorResponse('ID notifikasi tidak valid', 422);
}

if ($method === 'DELETE' && $id && is_numeric($id)) {
    $db->execute("DELETE FROM notifications WHERE id = ?", [(int)$id]);
    successResponse(null, 'Notifikasi dihapus');
}

errorResponse('Metode tidak didukung', 405);
