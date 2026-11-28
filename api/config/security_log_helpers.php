<?php
declare(strict_types=1);

/**
 * Catat insiden keamanan atau error aplikasi ke tabel security_error_logs
 * agar dapat dipantau di menu tersendiri (#/security-logs).
 */
function logSecurityOrErrorEvent(
    string $kategori,
    string $tingkat,
    string $endpoint,
    string $pesan,
    ?string $detailTeknis = null,
    ?int $userId = null
): void {
    $allowedKat = ['app_error', 'brute_force', 'security_violation'];
    $allowedLvl = ['info', 'warning', 'critical'];
    if (!in_array($kategori, $allowedKat, true)) $kategori = 'app_error';
    if (!in_array($tingkat, $allowedLvl, true)) $tingkat = 'warning';

    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? mb_substr((string)$_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    $uid = $userId ?? (isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null);
    if ($uid === 0) $uid = null;

    if ($kategori === 'app_error' || $tingkat === 'critical') {
        error_log("[{$kategori}:{$tingkat}] {$endpoint} - {$pesan}" . ($detailTeknis ? " | {$detailTeknis}" : ''));
    }

    try {
        $db = Database::getInstance();
        $db->execute(
            "INSERT INTO security_error_logs (kategori, tingkat, endpoint, pesan, detail_teknis, ip_address, user_id, user_agent)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                $kategori,
                $tingkat,
                mb_substr($endpoint, 0, 150),
                mb_substr($pesan, 0, 255),
                $detailTeknis ? mb_substr($detailTeknis, 0, 4000) : null,
                $ip ? mb_substr((string)$ip, 0, 45) : null,
                $uid,
                $ua
            ]
        );
    } catch (\Throwable $e) {
        // Jangan pernah gagalkan request utama bila tabel log belum dimigrasi
    }
}

/**
 * Helper ringkas untuk mencatat exception aplikasi pada blok catch (\Throwable $e).
 */
function logAppException(string $endpoint, string $pesan, \Throwable $e): void
{
    $detail = get_class($e) . ': ' . $e->getMessage() . ' at ' . basename($e->getFile()) . ':' . $e->getLine();
    logSecurityOrErrorEvent('app_error', 'critical', $endpoint, $pesan, $detail);
}
