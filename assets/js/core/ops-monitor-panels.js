// assets/js/core/ops-monitor-panels.js — Panel Tambahan Monitor Operasional (DB, Storage, Uji Koneksi & Portal)
const getApp = () => window.App;

export function renderHealthExtrasHtml(h) {
    const App = getApp();
    const tables = h?.db_tables?.tables || [];
    const prunable = h?.db_tables?.prunable || {};
    const sd = h?.storage_detail || { backups: [], orphans: [] };
    const backups = sd.backups || [];
    const orphans = sd.orphans || [];

    return `
        <div class="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <!-- Uji Konektivitas Cepat -->
            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <div class="text-xs font-bold text-slate-800 dark:text-slate-100">Uji Konektivitas Layanan</div>
                    <div id="ops-conn-result" class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Klik tombol untuk mengetes koneksi langsung dari server.</div>
                </div>
                <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <button type="button" data-ops-test-conn="smtp" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"><i class="ri-mail-check-line mr-1 text-indigo-500"></i>Uji SMTP</button>
                    <button type="button" data-ops-test-conn="redis" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"><i class="ri-flashlight-line mr-1 text-rose-500"></i>Uji Redis</button>
                    <button type="button" data-ops-test-conn="app_git" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"><i class="ri-git-branch-line mr-1 text-emerald-500"></i>Uji app-git</button>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <!-- 10 Tabel Terbesar MySQL -->
                <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div class="text-xs font-bold uppercase tracking-wider text-slate-500">10 Tabel Terbesar MySQL</div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-xs text-left">
                            <thead class="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                <tr><th class="py-1.5">Tabel</th><th class="py-1.5 text-right">Baris</th><th class="py-1.5 text-right">Ukuran</th></tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                                ${tables.map((t) => `
                                    <tr>
                                        <td class="py-1.5 font-mono text-slate-700 dark:text-slate-200">${App.escapeHtml(t.table_name)}</td>
                                        <td class="py-1.5 text-right font-mono text-slate-500">${App.formatNumber(t.row_count || 0)}</td>
                                        <td class="py-1.5 text-right font-mono font-bold text-slate-800 dark:text-slate-100">${t.size_mb || 0} MB</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Retensi Log, Backup & Orphan Uploads -->
                <div class="space-y-4">
                    <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Kebijakan Retensi Log</div>
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-600 dark:text-slate-300">Log Uptime &gt; 30 hari (<b class="font-mono">${prunable.uptime_30d || 0}</b>)</span>
                            <button type="button" data-ops-prune-logs="uptime_30d" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[11px] font-bold">Bersihkan</button>
                        </div>
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-600 dark:text-slate-300">Log Keamanan Selesai &gt; 30 hari (<b class="font-mono">${prunable.security_resolved_30d || 0}</b>)</span>
                            <button type="button" data-ops-prune-logs="security_resolved_30d" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[11px] font-bold">Bersihkan</button>
                        </div>
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-600 dark:text-slate-300">Jejak Audit &gt; 90 hari (<b class="font-mono">${prunable.audit_90d || 0}</b>)</span>
                            <button type="button" data-ops-prune-logs="audit_90d" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[11px] font-bold">Bersihkan</button>
                        </div>
                    </div>

                    <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                        <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Retensi Backup &amp; File Yatim (Uploads)</div>
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-600 dark:text-slate-300">Arsip Backup SQL tersimpan: <b class="font-mono">${backups.length}</b> file</span>
                            <button type="button" id="ops-prune-backups-btn" class="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[11px] font-bold">Sisakan 10 Terbaru</button>
                        </div>
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-600 dark:text-slate-300">File yatim di <code class="font-mono">uploads/</code>: <b class="font-mono ${orphans.length ? 'text-rose-600' : 'text-emerald-600'}">${orphans.length}</b> file</span>
                            ${orphans.length ? `<button type="button" id="ops-clean-orphans-btn" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold">Hapus File Yatim</button>` : '<span class="text-[11px] text-emerald-600 font-bold">Bersih</span>'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function renderSessionsExtrasHtml(portalSec) {
    const App = getApp();
    const lockouts = portalSec?.lockouts || [];
    const portalLogins = portalSec?.portal_logins || [];

    return `
        <div class="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Percobaan Login &amp; Blokir IP (30 Menit Terakhir)</div>
                ${lockouts.length ? lockouts.map((l) => `
                    <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                            <div class="font-mono font-bold text-slate-800 dark:text-slate-100">${App.escapeHtml(l.ip_address)} · <span class="text-rose-600">${l.attempts}x gagal</span></div>
                            <div class="text-[11px] text-slate-400 truncate">Akun: ${App.escapeHtml(l.usernames || '-')}</div>
                        </div>
                        <button type="button" data-unlock-ip="${App.escapeHtml(l.ip_address)}" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold shrink-0">Buka Blokir</button>
                    </div>
                `).join('') : '<div class="text-xs text-slate-400 py-3">Tidak ada IP yang mengalami kegagalan login berulang saat ini.</div>'}
            </div>

            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Login Terakhir Portal Klien</div>
                ${portalLogins.length ? portalLogins.map((cl) => `
                    <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                            <div class="font-bold text-slate-800 dark:text-slate-100 truncate">${App.escapeHtml(cl.nama_perusahaan)}</div>
                            <div class="text-[11px] text-slate-400 truncate">${App.escapeHtml(cl.email || '-')}</div>
                        </div>
                        <span class="font-mono text-[11px] text-slate-500 shrink-0">${App.formatDateTime(cl.portal_last_login_at)}</span>
                    </div>
                `).join('') : '<div class="text-xs text-slate-400 py-3">Belum ada riwayat login Portal Klien.</div>'}
            </div>
        </div>
    `;
}
