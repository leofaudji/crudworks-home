<?php
declare(strict_types=1);

// SecurityLogController.php - Menu Log Keamanan & Error Aplikasi (#/security-logs)
authCheck();
checkPermission('audit.view');
$db = Database::getInstance();

if ($method === 'POST') {
    if ($id === 'clear-resolved') {
        $db->execute("DELETE FROM security_error_logs WHERE is_resolved = 1");
        logActivity('security_logs.clear_resolved', 'security_error_logs', 0);
        successResponse(null, 'Log yang sudah ditandai selesai berhasil dibersihkan');
    }

    if ($id && is_numeric($id) && $action === 'resolve') {
        $logId = (int)$id;
        $row = $db->fetch("SELECT id, is_resolved FROM security_error_logs WHERE id = ? LIMIT 1", [$logId]);
        if (!$row) {
            errorResponse('Catatan log tidak ditemukan', 404);
        }
        $next = (int)$row['is_resolved'] === 1 ? 0 : 1;
        $db->execute("UPDATE security_error_logs SET is_resolved = ? WHERE id = ?", [$next, $logId]);
        successResponse(['is_resolved' => $next], $next === 1 ? 'Log ditandai selesai' : 'Log dibuka kembali');
    }

    errorResponse('Aksi tidak ditemukan', 404);
}

if ($method === 'GET') {
    $page = max(1, (int)($params['page'] ?? 1));
    $perPage = min(100, max(5, (int)($params['per_page'] ?? PER_PAGE)));
    $kategori = trim((string)($params['kategori'] ?? ''));
    $tingkat = trim((string)($params['tingkat'] ?? ''));
    $resolved = trim((string)($params['resolved'] ?? ''));
    $search = trim((string)($params['search'] ?? ''));

    $where = [];
    $bind = [];

    if (in_array($kategori, ['app_error', 'brute_force', 'security_violation'], true)) {
        $where[] = 's.kategori = ?';
        $bind[] = $kategori;
    }
    if (in_array($tingkat, ['info', 'warning', 'critical'], true)) {
        $where[] = 's.tingkat = ?';
        $bind[] = $tingkat;
    }
    if ($resolved === '0' || $resolved === '1') {
        $where[] = 's.is_resolved = ?';
        $bind[] = (int)$resolved;
    }
    if ($search !== '') {
        $like = "%{$search}%";
        $where[] = '(s.endpoint LIKE ? OR s.pesan LIKE ? OR s.ip_address LIKE ? OR s.detail_teknis LIKE ?)';
        array_push($bind, $like, $like, $like, $like);
    }

    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

    $summary = $db->fetch(
        "SELECT
            SUM(CASE WHEN kategori = 'app_error' AND is_resolved = 0 THEN 1 ELSE 0 END) AS open_app_error,
            SUM(CASE WHEN kategori = 'brute_force' AND is_resolved = 0 THEN 1 ELSE 0 END) AS open_brute_force,
            SUM(CASE WHEN kategori = 'security_violation' AND is_resolved = 0 THEN 1 ELSE 0 END) AS open_security_violation,
            SUM(CASE WHEN is_resolved = 0 THEN 1 ELSE 0 END) AS total_unresolved
         FROM security_error_logs"
    ) ?: [];

    $offset = ($page - 1) * $perPage;
    $total = (int)$db->count("SELECT COUNT(*) FROM security_error_logs s {$whereSql}", $bind);
    $rows = $db->fetchAll(
        "SELECT s.*, u.username, u.nama_lengkap
         FROM security_error_logs s
         LEFT JOIN users u ON s.user_id = u.id
         {$whereSql}
         ORDER BY s.is_resolved ASC, s.created_at DESC, s.id DESC
         LIMIT {$perPage} OFFSET {$offset}",
        $bind
    );

    paginatedResponse($rows, $total, $page, $perPage, ['summary' => $summary]);
}

errorResponse('Metode tidak didukung', 405);
