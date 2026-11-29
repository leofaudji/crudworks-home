# scripts/verify.ps1 — Gerbang Verifikasi Terpadu (PHP, JS, JSON, Line Budget)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "== 1. Validasi Sintaks PHP (php -l) ==" -ForegroundColor Cyan
$phpCmdObj = Get-Command php -ErrorAction SilentlyContinue
$phpCmd = if ($phpCmdObj) { $phpCmdObj.Source } else { $null }
if (-not $phpCmd) {
    $phpExe = Get-ChildItem "D:\laragon\bin\php\php*\php.exe","C:\laragon\bin\php\php*\php.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
    if ($phpExe) { $phpCmd = $phpExe.FullName }
}
$phpFiles = Get-ChildItem -Path "api" -Filter "*.php" -Recurse
if (-not $phpCmd) {
    Write-Host "WARNING: php.exe tidak ditemukan di PATH maupun Laragon, melewati php -l." -ForegroundColor Yellow
} else {
    $phpFailed = 0
    foreach ($f in $phpFiles) {
        $out = & $phpCmd -l $f.FullName 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Host "FAIL: $($f.FullName) -> $out" -ForegroundColor Red
            $phpFailed++
        }
    }
    Write-Host "PHP checked: $($phpFiles.Count) files, Failed: $phpFailed"
    if ($phpFailed -gt 0) { exit 1 }
}

Write-Host "`n== 2. Validasi Sintaks JS (node -c) ==" -ForegroundColor Cyan
$jsFiles = @()
$jsFiles += Get-ChildItem -Path "assets/js" -Filter "*.js" -Recurse
$jsFiles += Get-ChildItem -Path "portal" -Filter "*.js" -Recurse
$jsFiles += Get-Item "sw.js"
$jsFailed = 0
foreach ($f in $jsFiles) {
    $out = & node -c $f.FullName 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAIL: $($f.FullName) -> $out" -ForegroundColor Red
        $jsFailed++
    }
}
Write-Host "JS checked: $($jsFiles.Count) files, Failed: $jsFailed"
if ($jsFailed -gt 0) { exit 1 }

Write-Host "`n== 3. Validasi JSON (api/config/menus.json) ==" -ForegroundColor Cyan
try {
    $null = Get-Content "api/config/menus.json" -Raw -Encoding UTF8 | ConvertFrom-Json
    Write-Host "menus.json: VALID" -ForegroundColor Green
} catch {
    Write-Host "menus.json: INVALID -> $_" -ForegroundColor Red
    exit 1
}

Write-Host "`n== 4. Audit Ukuran File (> 500 baris, info refactor bertahap) ==" -ForegroundColor Yellow
$oversized = @()
foreach ($f in ($phpFiles + $jsFiles)) {
    $lines = (Get-Content $f.FullName).Count
    if ($lines -gt 500) {
        $oversized += [PSCustomObject]@{
            File  = $f.FullName.Replace("$root\", "")
            Lines = $lines
        }
    }
}
if ($oversized.Count -gt 0) {
    $oversized | Sort-Object Lines -Descending | Format-Table -AutoSize
} else {
    Write-Host "Semua file <= 500 baris." -ForegroundColor Green
}

Write-Host "`n== 5. Audit Keamanan Dasar (API, Aset & Frontend) ==" -ForegroundColor Cyan
$secFailed = 0

$errLeaks = Select-String -Path "api/controllers/*.php","api/config/*.php" -Pattern "errorResponse\(.*getMessage\(\)"
if ($errLeaks) {
    Write-Host "FAIL: Ditemukan kebocoran getMessage() pada errorResponse():" -ForegroundColor Red
    $errLeaks | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber)" -ForegroundColor Red }
    $secFailed++
} else {
    Write-Host "API Error Sanitization: OK (0 kebocoran)" -ForegroundColor Green
}

if (-not (Test-Path "uploads/.htaccess")) {
    Write-Host "FAIL: uploads/.htaccess tidak ditemukan!" -ForegroundColor Red
    $secFailed++
} else {
    Write-Host "Asset Upload Protection (uploads/.htaccess): OK" -ForegroundColor Green
}

$rootHt = Get-Content ".htaccess" -Raw -ErrorAction SilentlyContinue
if (-not ($rootHt -match "Content-Security-Policy")) {
    Write-Host "FAIL: Header Content-Security-Policy belum ada di .htaccess!" -ForegroundColor Red
    $secFailed++
} else {
    Write-Host "CSP Header (.htaccess): OK" -ForegroundColor Green
}

$evalHits = Select-String -Path ($jsFiles | ForEach-Object { $_.FullName }) -Pattern "\beval\s*\("
if ($evalHits) {
    Write-Host "FAIL: Ditemukan pemanggilan eval() di JavaScript!" -ForegroundColor Red
    $secFailed++
} else {
    Write-Host "Frontend Safe JS (no eval): OK" -ForegroundColor Green
}

if ($secFailed -gt 0) { exit 1 }

Write-Host "`n== 6. Audit Keamanan Tingkat Lanjut ==" -ForegroundColor Cyan
$advFailed = 0

# 6a. Proteksi File Sensitif di .htaccess
$sensitivePatterns = @('.env', 'database\.sql', 'backups', 'scratch', 'migrations')
$missingHtRules = @()
foreach ($pat in $sensitivePatterns) {
    if (-not $rootHt.Contains($pat)) { $missingHtRules += $pat }
}
if ($missingHtRules.Count -gt 0) {
    Write-Host "FAIL: .htaccess belum memblokir pola sensitif: $($missingHtRules -join ', ')" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "Sensitive File Exposure (.htaccess): OK" -ForegroundColor Green
}

# 6b. Audit Autentikasi pada Controller Non-Publik
$publicControllers = @(
    'AuthController.php', 'PortalAuthController.php',
    'PublicInvoiceController.php', 'PublicQuotationController.php',
    'PublicStatusController.php', 'PaymentGatewayController.php',
    'ClientPortalController.php'
)
$unprotectedControllers = @()
foreach ($cf in (Get-ChildItem "api/controllers/*.php")) {
    if ($publicControllers -contains $cf.Name) { continue }
    $raw = Get-Content $cf.FullName -Raw -Encoding UTF8
    if (-not ($raw -match 'authCheck\s*\(|portalAuthCheck\s*\(')) {
        $unprotectedControllers += $cf.Name
    }
}
if ($unprotectedControllers.Count -gt 0) {
    Write-Host "FAIL: Controller tanpa authCheck(): $($unprotectedControllers -join ', ')" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "Controller Auth Guard: OK" -ForegroundColor Green
}

# 6c. Audit CORS & CSRF di api/index.php
$apiIndexRaw = Get-Content "api/index.php" -Raw -Encoding UTF8
if ($apiIndexRaw -match 'Access-Control-Allow-Origin:\s*\*') {
    Write-Host "FAIL: Ditemukan wildcard CORS (*) pada api/index.php!" -ForegroundColor Red
    $advFailed++
} elseif (-not ($apiIndexRaw -match 'verifyCsrfToken\s*\(')) {
    Write-Host "FAIL: verifyCsrfToken() tidak ditemukan pada api/index.php!" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "CORS & CSRF Enforcement (api/index.php): OK" -ForegroundColor Green
}

# 6d. Pemindaian Fungsi Berbahaya PHP & JS
$phpDanger = Select-String -Path ($phpFiles | ForEach-Object { $_.FullName }) -Pattern '\bcreate_function\s*\('
$unsafeUnserialize = Select-String -Path ($phpFiles | ForEach-Object { $_.FullName }) -Pattern '\bunserialize\s*\(' | Where-Object { $_.Line -notmatch 'allowed_classes.*false' }
$jsDanger = Select-String -Path ($jsFiles | ForEach-Object { $_.FullName }) -Pattern '(document\.write\s*\(|new\s+Function\s*\()'
if ($phpDanger -or $unsafeUnserialize -or $jsDanger) {
    if ($phpDanger) { $phpDanger | ForEach-Object { Write-Host "FAIL PHP Danger: $($_.Filename):$($_.LineNumber)" -ForegroundColor Red } }
    if ($unsafeUnserialize) { $unsafeUnserialize | ForEach-Object { Write-Host "FAIL Unsafe unserialize(): $($_.Filename):$($_.LineNumber)" -ForegroundColor Red } }
    if ($jsDanger) { $jsDanger | ForEach-Object { Write-Host "FAIL JS Danger: $($_.Filename):$($_.LineNumber)" -ForegroundColor Red } }
    $advFailed++
} else {
    Write-Host "Dangerous Functions (PHP/JS): OK" -ForegroundColor Green
}

# 6e. Pemindaian Kredensial / Secret Hardcoded
$secretHits = Select-String -Path (($phpFiles + $jsFiles) | ForEach-Object { $_.FullName }) -Pattern '(-----BEGIN (RSA )?PRIVATE KEY-----|sk_live_[A-Za-z0-9]{16,}|AIzaSy[A-Za-z0-9_-]{20,})'
if ($secretHits) {
    Write-Host "FAIL: Potensi secret/private key hardcoded ditemukan!" -ForegroundColor Red
    $secretHits | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber)" -ForegroundColor Red }
    $advFailed++
} else {
    Write-Host "Hardcoded Secret Scan: OK" -ForegroundColor Green
}

# 6f. Deteksi Konkatenasi Variabel Langsung pada Query SQL
$sqlConcat = Select-String -Path ($phpFiles | ForEach-Object { $_.FullName }) -Pattern '->(fetch|fetchAll|execute|count)\s*\(\s*["''][^"'']*\.\s*\$'
if ($sqlConcat) {
    Write-Host "WARNING: Ditemukan konkatenasi variabel di query SQL (tinjau whitelist):" -ForegroundColor Yellow
    $sqlConcat | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber)" -ForegroundColor Yellow }
} else {
    Write-Host "SQL Concatenation Scan: OK" -ForegroundColor Green
}

# 6g. Audit Upload Terpusat (move_uploaded_file hanya di api/index.php)
$rawUploads = Select-String -Path ($phpFiles | ForEach-Object { $_.FullName }) -Pattern 'move_uploaded_file\s*\(' | Where-Object { $_.Filename -ne 'index.php' }
if ($rawUploads) {
    Write-Host "FAIL: Ditemukan move_uploaded_file() di luar saveUploadedFile():" -ForegroundColor Red
    $rawUploads | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber)" -ForegroundColor Red }
    $advFailed++
} else {
    Write-Host "Centralized Upload Guard: OK" -ForegroundColor Green
}

# 6h. Audit Session Fixation & Cookie Hardening
$appConfigRaw = Get-Content "api/config/app.php" -Raw -Encoding UTF8
$authCtrlRaw = Get-Content "api/controllers/AuthController.php" -Raw -Encoding UTF8
$portalAuthRaw = Get-Content "api/controllers/PortalAuthController.php" -Raw -Encoding UTF8
if (-not ($appConfigRaw -match 'session\.cookie_httponly' -and $appConfigRaw -match 'session\.use_strict_mode' -and $authCtrlRaw -match 'session_regenerate_id' -and $portalAuthRaw -match 'session_regenerate_id')) {
    Write-Host "FAIL: Hardening cookie sesi atau session_regenerate_id() belum lengkap!" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "Session Cookie & Fixation Guard: OK" -ForegroundColor Green
}

# 6i. Audit Proteksi SSRF & CSV Formula Injection
$vaultRaw = Get-Content "api/config/vault_helpers.php" -Raw -Encoding UTF8
$entRaw = Get-Content "api/config/enterprise_helpers.php" -Raw -Encoding UTF8
$utilsRaw = Get-Content "assets/js/core/utils.js" -Raw -Encoding UTF8
if (-not ($appConfigRaw -match 'function isSafeExternalUrl' -and $vaultRaw -match 'isSafeExternalUrl\s*\(' -and $entRaw -match 'isSafeExternalUrl\s*\(')) {
    Write-Host "FAIL: Proteksi SSRF (isSafeExternalUrl) belum terpasang di Watchdog/Webhook!" -ForegroundColor Red
    $advFailed++
} elseif (-not ($utilsRaw -match 'exportCsv' -and $utilsRaw.Contains('=+\-@\t\r'))) {
    Write-Host "FAIL: Proteksi CSV Formula Injection belum aktif di utils.js!" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "SSRF & CSV Formula Injection Guard: OK" -ForegroundColor Green
}

# 6j. Audit Isolasi Tenant Portal Klien
$portalHelpersRaw = Get-Content "api/config/portal_helpers.php" -Raw -Encoding UTF8
if (-not ($portalHelpersRaw -match 'client_id\s*=')) {
    Write-Host "FAIL: portal_helpers.php tidak memiliki filter isolasi client_id!" -ForegroundColor Red
    $advFailed++
} else {
    Write-Host "Client Portal Tenant Isolation: OK" -ForegroundColor Green
}

if ($advFailed -gt 0) { exit 1 }

Write-Host "`nVerifikasi selesai dengan status LOLOS." -ForegroundColor Green
exit 0
