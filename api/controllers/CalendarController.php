<?php
declare(strict_types=1);

// CalendarController.php - Kalender Operasional Terpadu
authCheck();
checkPermission('dashboard.view');
$db = Database::getInstance();

if ($method !== 'GET') {
    errorResponse('Metode tidak didukung', 405);
}

$month = trim((string)($params['month'] ?? date('Y-m')));
if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
    $month = date('Y-m');
}
$startDate = $month . '-01';
$endDate = date('Y-m-t', strtotime($startDate));

$events = [];

// 1. Faktur Jatuh Tempo
$invoices = $db->fetchAll(
    "SELECT i.id, i.nomor_invoice, i.tanggal_jatuh_tempo, i.sisa_tagihan, i.status, c.nama_perusahaan
     FROM invoices i
     JOIN clients c ON i.client_id = c.id
     WHERE i.tanggal_jatuh_tempo BETWEEN ? AND ?
       AND i.status NOT IN ('lunas', 'batal')
     ORDER BY i.tanggal_jatuh_tempo ASC",
    [$startDate, $endDate]
);
foreach ($invoices as $inv) {
    $events[] = [
        'date' => $inv['tanggal_jatuh_tempo'],
        'type' => 'invoice',
        'title' => $inv['nomor_invoice'] . ' — ' . $inv['nama_perusahaan'],
        'subtitle' => 'Jatuh Tempo · ' . formatIDR((float)$inv['sisa_tagihan']),
        'status' => $inv['status'],
        'url' => '#/invoices'
    ];
}

// 2. Target Termin Proyek
$milestones = $db->fetchAll(
    "SELECT pm.id, pm.nama_milestone, pm.tanggal_target, pm.nominal, p.nama_project, c.nama_perusahaan
     FROM project_milestones pm
     JOIN projects p ON pm.project_id = p.id
     JOIN clients c ON p.client_id = c.id
     WHERE pm.tanggal_target BETWEEN ? AND ?
       AND pm.status = 'rencana'
       AND p.status != 'dibatalkan'
     ORDER BY pm.tanggal_target ASC",
    [$startDate, $endDate]
);
foreach ($milestones as $ms) {
    $events[] = [
        'date' => $ms['tanggal_target'],
        'type' => 'milestone',
        'title' => $ms['nama_milestone'] . ' (' . $ms['nama_project'] . ')',
        'subtitle' => $ms['nama_perusahaan'] . ' · ' . formatIDR((float)$ms['nominal']),
        'status' => 'rencana',
        'url' => '#/projects'
    ];
}

// 3. Jadwal Tagihan Berulang
$recurrings = $db->fetchAll(
    "SELECT r.id, r.judul, r.frekuensi, r.berikutnya_dibuat_at, c.nama_perusahaan
     FROM recurring_invoices r
     JOIN clients c ON r.client_id = c.id
     WHERE r.berikutnya_dibuat_at BETWEEN ? AND ?
       AND r.status = 'aktif'
     ORDER BY r.berikutnya_dibuat_at ASC",
    [$startDate, $endDate]
);
foreach ($recurrings as $rc) {
    $events[] = [
        'date' => $rc['berikutnya_dibuat_at'],
        'type' => 'recurring',
        'title' => $rc['judul'] . ' — ' . $rc['nama_perusahaan'],
        'subtitle' => 'Tagihan Berulang (' . ucfirst((string)$rc['frekuensi']) . ')',
        'status' => 'aktif',
        'url' => '#/recurring'
    ];
}

// 4. Domain / Hosting / SLA Kedaluwarsa
$maintenances = $db->fetchAll(
    "SELECT m.id, m.nama_aset, m.domain_name, m.tanggal_berakhir, c.nama_perusahaan
     FROM maintenance_sla m
     JOIN clients c ON m.client_id = c.id
     WHERE m.tanggal_berakhir BETWEEN ? AND ?
       AND m.status = 'aktif'
     ORDER BY m.tanggal_berakhir ASC",
    [$startDate, $endDate]
);
foreach ($maintenances as $mt) {
    $asetLabel = $mt['domain_name'] ?: $mt['nama_aset'];
    $events[] = [
        'date' => $mt['tanggal_berakhir'],
        'type' => 'maintenance',
        'title' => $asetLabel . ' — ' . $mt['nama_perusahaan'],
        'subtitle' => 'Masa SLA / Domain Berakhir',
        'status' => 'aktif',
        'url' => '#/maintenance'
    ];
}

usort($events, static fn($a, $b) => strcmp($a['date'], $b['date']));

$summary = [
    'total' => count($events),
    'invoice' => count($invoices),
    'milestone' => count($milestones),
    'recurring' => count($recurrings),
    'maintenance' => count($maintenances)
];

successResponse([
    'month' => $month,
    'start' => $startDate,
    'end' => $endDate,
    'events' => $events,
    'summary' => $summary
]);
