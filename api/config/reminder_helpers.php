<?php
declare(strict_types=1);

/**
 * Jalankan pengingat jatuh tempo faktur & perpanjangan SLA/domain secara aman (anti-duplikat).
 */
function runScheduledEmailReminders(bool $dryRun = false): array
{
    $db = Database::getInstance();
    $cfg = getAppSettingsMap();
    $hasLogo = resolveCompanyEmailLogoPath($cfg) !== null;

    $invoicesSent = 0;
    $maintenanceSent = 0;
    $failed = 0;
    $details = [];

    // 1. Faktur belum lunas: H-3, Hari-H (0), atau terlambat >= 7 hari, belum dikirim dalam 7 hari terakhir
    $dueInvoices = $db->fetchAll(
        "SELECT i.*, c.nama_perusahaan, c.email as client_email, c.cc_email as client_cc_email, c.penanggung_jawab,
                DATEDIFF(i.tanggal_jatuh_tempo, CURDATE()) as days_left
         FROM invoices i
         JOIN clients c ON i.client_id = c.id
         WHERE i.status IN ('dikirim', 'sebagian', 'jatuh_tempo')
           AND i.sisa_tagihan > 0.01
           AND c.email IS NOT NULL AND c.email <> ''
           AND (
               DATEDIFF(i.tanggal_jatuh_tempo, CURDATE()) IN (3, 0)
               OR DATEDIFF(i.tanggal_jatuh_tempo, CURDATE()) <= -7
           )
           AND (i.last_sent_at IS NULL OR i.last_sent_at < DATE_SUB(NOW(), INTERVAL 7 DAY))
         ORDER BY i.tanggal_jatuh_tempo ASC
         LIMIT 30"
    );

    foreach ($dueInvoices as $inv) {
        $daysLeft = (int)$inv['days_left'];
        $tag = $daysLeft > 0 ? "Pengingat H-{$daysLeft}" : ($daysLeft === 0 ? 'Jatuh Tempo Hari Ini' : 'Tunggakan Jatuh Tempo');
        if ($dryRun) {
            $details[] = "[DRY-RUN] Faktur {$inv['nomor_invoice']} ({$tag}) -> {$inv['client_email']}";
            $invoicesSent++;
            continue;
        }
        $token = $inv['public_token'] ?: bin2hex(random_bytes(24));
        if (empty($inv['public_token'])) {
            $db->execute("UPDATE invoices SET public_token = ? WHERE id = ?", [$token, (int)$inv['id']]);
        }
        $portalUrl = buildPublicAppUrl('#/public-invoice?token=' . urlencode($token));
        $subject = "{$tag}: Faktur {$inv['nomor_invoice']} - " . ($cfg['company_name'] ?? 'CRUDWorks ERP');
        $html = buildInvoiceEmailHtml($inv, $cfg, $portalUrl, $hasLogo, false);
        $res = sendErpEmail(
            (string)$inv['client_email'],
            (string)($inv['penanggung_jawab'] ?: $inv['nama_perusahaan']),
            $subject,
            $html,
            'invoice',
            (int)$inv['id'],
            [],
            (string)($inv['client_cc_email'] ?? '')
        );
        if (!empty($res['success'])) {
            $db->execute("UPDATE invoices SET last_sent_at = NOW(), last_sent_via = 'email' WHERE id = ?", [(int)$inv['id']]);
            $invoicesSent++;
            $details[] = "Faktur {$inv['nomor_invoice']} ({$tag}) -> {$inv['client_email']}";
        } else {
            $failed++;
            $details[] = "GAGAL Faktur {$inv['nomor_invoice']}: " . ($res['message'] ?? 'Unknown');
        }
    }

    // 2. Perpanjangan SLA / Domain <= 30 hari, belum diingatkan dalam 14 hari terakhir
    $expiringSla = $db->fetchAll(
        "SELECT m.*, c.nama_perusahaan, c.email as client_email, c.cc_email as client_cc_email, c.penanggung_jawab,
                DATEDIFF(m.tanggal_berakhir, CURDATE()) as days_left
         FROM maintenance_sla m
         JOIN clients c ON m.client_id = c.id
         WHERE m.status = 'aktif'
           AND m.tanggal_berakhir IS NOT NULL
           AND DATEDIFF(m.tanggal_berakhir, CURDATE()) BETWEEN 0 AND 30
           AND c.email IS NOT NULL AND c.email <> ''
           AND NOT EXISTS (
               SELECT 1 FROM email_logs el
               WHERE el.entity_type = 'maintenance' AND el.entity_id = m.id
                 AND el.status = 'sent' AND el.created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
           )
         ORDER BY m.tanggal_berakhir ASC
         LIMIT 30"
    );

    foreach ($expiringSla as $sla) {
        $daysLeft = (int)$sla['days_left'];
        if ($dryRun) {
            $details[] = "[DRY-RUN] SLA/Domain {$sla['nama_aset']} (H-{$daysLeft}) -> {$sla['client_email']}";
            $maintenanceSent++;
            continue;
        }
        $compName = htmlspecialchars((string)($cfg['company_name'] ?? 'CRUDWorks ERP'));
        $pic = htmlspecialchars((string)($sla['penanggung_jawab'] ?: $sla['nama_perusahaan']));
        $aset = htmlspecialchars((string)($sla['nama_aset'] ?: $sla['domain_name'] ?: 'Layanan'));
        $exp = htmlspecialchars((string)$sla['tanggal_berakhir']);
        $logoHtml = $hasLogo ? "<div style='margin-bottom:12px'><img src='cid:company-logo' alt='{$compName}' style='max-height:36px;width:auto;display:inline-block;background:#ffffff;padding:6px 10px;border-radius:8px'></div>" : '';
        $html = "<div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;color:#1e293b;background:#ffffff'>
            <div style='background:#0f172a;color:#fff;padding:24px'>{$logoHtml}<h2 style='margin:0;font-size:20px'>Pengingat Perpanjangan Layanan &amp; Domain</h2></div>
            <div style='padding:24px;line-height:1.6;font-size:14px'>
                <p>Yth. <b>{$pic}</b>,</p>
                <p>Masa aktif layanan/domain <b>{$aset}</b> akan berakhir dalam <b>{$daysLeft} hari</b> (tanggal <b>{$exp}</b>). Mohon konfirmasi perpanjangan agar layanan tetap berjalan lancar.</p>
                <p style='font-size:12px;color:#64748b;margin-top:20px'>Hormat kami,<br><b>{$compName}</b></p>
            </div></div>";
        $subject = "Pengingat Perpanjangan {$sla['nama_aset']} (H-{$daysLeft}) - " . ($cfg['company_name'] ?? 'CRUDWorks ERP');
        $res = sendErpEmail(
            (string)$sla['client_email'],
            (string)($sla['penanggung_jawab'] ?: $sla['nama_perusahaan']),
            $subject,
            $html,
            'maintenance',
            (int)$sla['id'],
            [],
            (string)($sla['client_cc_email'] ?? '')
        );
        if (!empty($res['success'])) {
            $maintenanceSent++;
            $details[] = "SLA {$sla['nama_aset']} (H-{$daysLeft}) -> {$sla['client_email']}";
        } else {
            $failed++;
            $details[] = "GAGAL SLA {$sla['nama_aset']}: " . ($res['message'] ?? 'Unknown');
        }
    }

    return [
        'invoices_sent' => $invoicesSent,
        'maintenance_sent' => $maintenanceSent,
        'failed' => $failed,
        'details' => $details,
    ];
}

function reminderStageFromDaysLeft(int $daysLeft): ?string
{
    if ($daysLeft <= -1 && $daysLeft >= -7) return 'H+1';
    if ($daysLeft === 0) return 'H0';
    if ($daysLeft >= 1 && $daysLeft <= 3) return 'H-3';
    if ($daysLeft >= 4 && $daysLeft <= 7) return 'H-7';
    return null;
}

function scanDueReminderCandidates(Database $db): array
{
    $candidates = [];

    $invRows = $db->fetchAll(
        "SELECT i.id, i.client_id, i.nomor_invoice, i.tanggal_jatuh_tempo, i.sisa_tagihan,
                DATEDIFF(i.tanggal_jatuh_tempo, CURDATE()) AS days_left,
                c.nama_perusahaan, c.email, c.telepon
         FROM invoices i
         JOIN clients c ON i.client_id = c.id
         WHERE i.status IN ('dikirim', 'sebagian', 'jatuh_tempo')
           AND i.sisa_tagihan > 0.01
           AND DATEDIFF(i.tanggal_jatuh_tempo, CURDATE()) BETWEEN -7 AND 7"
    );
    foreach ($invRows as $r) {
        $stage = reminderStageFromDaysLeft((int)$r['days_left']);
        if (!$stage) continue;
        $candidates[] = [
            'entity_type' => 'invoice',
            'entity_id' => (int)$r['id'],
            'client_id' => (int)$r['client_id'],
            'client_name' => (string)$r['nama_perusahaan'],
            'email' => (string)($r['email'] ?? ''),
            'telepon' => (string)($r['telepon'] ?? ''),
            'reminder_stage' => $stage,
            'target_date' => (string)$r['tanggal_jatuh_tempo'],
            'days_left' => (int)$r['days_left'],
            'label' => "Faktur {$r['nomor_invoice']}",
            'summary' => "Faktur {$r['nomor_invoice']} ({$r['nama_perusahaan']}) sisa Rp " . number_format((float)$r['sisa_tagihan'], 0, ',', '.') . " [{$stage}]",
            'tautan' => '#/invoices',
        ];
    }

    $slaRows = $db->fetchAll(
        "SELECT m.id, m.client_id, m.nama_aset, m.domain_name, m.tanggal_berakhir, m.ssl_valid_until,
                DATEDIFF(m.tanggal_berakhir, CURDATE()) AS days_left,
                DATEDIFF(m.ssl_valid_until, CURDATE()) AS ssl_days_left,
                c.nama_perusahaan, c.email, c.telepon
         FROM maintenance_sla m
         JOIN clients c ON m.client_id = c.id
         WHERE m.status IN ('aktif', 'segera_kadaluwarsa')
           AND (
               DATEDIFF(m.tanggal_berakhir, CURDATE()) BETWEEN -7 AND 7
               OR (m.ssl_valid_until IS NOT NULL AND DATEDIFF(m.ssl_valid_until, CURDATE()) BETWEEN -7 AND 7)
           )"
    );
    foreach ($slaRows as $r) {
        $stage = reminderStageFromDaysLeft((int)$r['days_left']);
        if ($stage) {
            $candidates[] = [
                'entity_type' => 'maintenance',
                'entity_id' => (int)$r['id'],
                'client_id' => (int)$r['client_id'],
                'client_name' => (string)$r['nama_perusahaan'],
                'email' => (string)($r['email'] ?? ''),
                'telepon' => (string)($r['telepon'] ?? ''),
                'reminder_stage' => $stage,
                'target_date' => (string)$r['tanggal_berakhir'],
                'days_left' => (int)$r['days_left'],
                'label' => "SLA/Domain {$r['nama_aset']}",
                'summary' => "Perpanjangan {$r['nama_aset']} ({$r['nama_perusahaan']}) jatuh tempo {$r['tanggal_berakhir']} [{$stage}]",
                'tautan' => '#/maintenance',
            ];
        }
        if ($r['ssl_valid_until'] !== null && $r['ssl_days_left'] !== null) {
            $sslStage = reminderStageFromDaysLeft((int)$r['ssl_days_left']);
            if ($sslStage) {
                $dom = $r['domain_name'] ?: $r['nama_aset'];
                $candidates[] = [
                    'entity_type' => 'ssl',
                    'entity_id' => (int)$r['id'],
                    'client_id' => (int)$r['client_id'],
                    'client_name' => (string)$r['nama_perusahaan'],
                    'email' => (string)($r['email'] ?? ''),
                    'telepon' => (string)($r['telepon'] ?? ''),
                    'reminder_stage' => $sslStage,
                    'target_date' => (string)$r['ssl_valid_until'],
                    'days_left' => (int)$r['ssl_days_left'],
                    'label' => "SSL {$dom}",
                    'summary' => "Sertifikat SSL {$dom} ({$r['nama_perusahaan']}) berakhir {$r['ssl_valid_until']} [{$sslStage}]",
                    'tautan' => '#/maintenance',
                ];
            }
        }
    }

    $ctRows = $db->fetchAll(
        "SELECT ct.id, ct.client_id, ct.nomor_kontrak, ct.judul_kontrak, ct.tanggal_selesai,
                DATEDIFF(ct.tanggal_selesai, CURDATE()) AS days_left,
                c.nama_perusahaan, c.email, c.telepon
         FROM contracts ct
         JOIN clients c ON ct.client_id = c.id
         WHERE ct.status IN ('terkirim', 'ditandatangani')
           AND ct.tanggal_selesai IS NOT NULL
           AND DATEDIFF(ct.tanggal_selesai, CURDATE()) BETWEEN -7 AND 7"
    );
    foreach ($ctRows as $r) {
        $stage = reminderStageFromDaysLeft((int)$r['days_left']);
        if (!$stage) continue;
        $candidates[] = [
            'entity_type' => 'contract',
            'entity_id' => (int)$r['id'],
            'client_id' => (int)$r['client_id'],
            'client_name' => (string)$r['nama_perusahaan'],
            'email' => (string)($r['email'] ?? ''),
            'telepon' => (string)($r['telepon'] ?? ''),
            'reminder_stage' => $stage,
            'target_date' => (string)$r['tanggal_selesai'],
            'days_left' => (int)$r['days_left'],
            'label' => "Kontrak {$r['nomor_kontrak']}",
            'summary' => "Kontrak {$r['nomor_kontrak']} ({$r['nama_perusahaan']}) berakhir {$r['tanggal_selesai']} [{$stage}]",
            'tautan' => '#/contracts',
        ];
    }

    $existingMap = [];
    try {
        $logged = $db->fetchAll(
            "SELECT entity_type, entity_id, reminder_stage, target_date
             FROM due_reminder_logs
             WHERE sent_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
        );
        foreach ($logged as $l) {
            $k = "{$l['entity_type']}|{$l['entity_id']}|{$l['reminder_stage']}|{$l['target_date']}";
            $existingMap[$k] = true;
        }
    } catch (\Throwable $e) {
        // Tabel belum tersedia
    }

    $pending = [];
    foreach ($candidates as $c) {
        $k = "{$c['entity_type']}|{$c['entity_id']}|{$c['reminder_stage']}|{$c['target_date']}";
        if (empty($existingMap[$k])) {
            $pending[] = $c;
        }
    }

    return $pending;
}

function runScheduledDueReminders(Database $db, ?int $userId = null): array
{
    $pending = scanDueReminderCandidates($db);
    if (empty($pending)) {
        return ['sent' => 0, 'items' => []];
    }

    $pdo = $db->getPdo();
    $stmtLog = $pdo->prepare(
        "INSERT IGNORE INTO due_reminder_logs
         (entity_type, entity_id, client_id, reminder_stage, target_date, channel, recipient, summary, sent_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmtNotif = $pdo->prepare(
        "INSERT INTO notifications (judul, pesan, tautan, tipe) VALUES (?, ?, ?, ?)"
    );

    $sentCount = 0;
    $processed = [];
    foreach ($pending as $item) {
        $channel = !empty($item['email']) ? 'email' : 'system';
        $recipient = $item['email'] ?: ($item['telepon'] ?: $item['client_name']);

        $stmtLog->execute([
            $item['entity_type'],
            $item['entity_id'],
            $item['client_id'],
            $item['reminder_stage'],
            $item['target_date'],
            $channel,
            mb_substr((string)$recipient, 0, 150),
            mb_substr((string)$item['summary'], 0, 255),
            $userId
        ]);

        if ($stmtLog->rowCount() > 0) {
            $sentCount++;
            $tipe = in_array($item['reminder_stage'], ['H0', 'H+1'], true) ? 'warning' : 'info';
            $stmtNotif->execute([
                'Pengingat Jatuh Tempo ' . $item['reminder_stage'],
                $item['summary'],
                $item['tautan'],
                $tipe
            ]);
            if (!empty($item['email']) && function_exists('sendErpEmail')) {
                try {
                    sendErpEmail(
                        $item['email'],
                        $item['client_name'],
                        "Pengingat Jatuh Tempo ({$item['reminder_stage']}): {$item['label']}",
                        "<p>Halo Tim <b>" . htmlspecialchars($item['client_name']) . "</b>,</p><p>" . htmlspecialchars($item['summary']) . "</p><p>Mohon tindak lanjut sebelum atau pada tanggal <b>" . htmlspecialchars($item['target_date']) . "</b>. Terima kasih.</p>",
                        $item['entity_type'],
                        (int)$item['entity_id']
                    );
                } catch (\Throwable $e) {
                    error_log('[reminder_helpers] Email skip: ' . $e->getMessage());
                }
            }
            $processed[] = $item;
        }
    }

    return ['sent' => $sentCount, 'items' => $processed];
}
