// ============================================
// MONITOR OPERASIONAL TERPADU (#/ops-monitor)
// ============================================
const { renderHealthExtrasHtml, renderSessionsExtrasHtml } = await import(`../core/ops-monitor-panels.js?v=${encodeURIComponent(window.App?.version || '1')}`);

const TAB_LABELS = [
    { id: 'health', label: 'Kesehatan Sistem', icon: 'ri-heart-pulse-line' },
    { id: 'sessions', label: 'Sesi Aktif', icon: 'ri-device-line' },
    { id: 'watchdog', label: 'Watchdog Uptime & SSL', icon: 'ri-global-line' },
    { id: 'outbox', label: 'Outbox Gagal', icon: 'ri-mail-close-line' },
    { id: 'integrity', label: 'Integritas Keuangan', icon: 'ri-shield-check-line' }
];

let currentTab = 'health';
let opsData = null;

function parseTabFromHash() {
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
        const usp = new URLSearchParams(hash.slice(qIdx + 1));
        const t = usp.get('tab');
        if (t && TAB_LABELS.some((x) => x.id === t)) return t;
    }
    return 'health';
}

function summarizeUa(ua) {
    const s = String(ua || '-');
    if (s.includes('Edg/')) return 'Microsoft Edge';
    if (s.includes('Chrome/')) return 'Google Chrome';
    if (s.includes('Firefox/')) return 'Mozilla Firefox';
    if (s.includes('Safari/') && !s.includes('Chrome')) return 'Safari';
    return s.length > 36 ? s.slice(0, 36) + '...' : s;
}

export async function init(container) {
    currentTab = parseTabFromHash();

    container.innerHTML = `
        <div class="lg:h-[calc(100vh-148px)] flex flex-col gap-4 pb-24 lg:pb-0">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div>
                    <h1 class="text-xl font-black text-slate-900 dark:text-white tracking-tight">Monitor Operasional</h1>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Kesehatan server, sesi aktif, SSL klien, dan integritas jurnal.</p>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" id="ops-due-rem-btn" class="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors">
                        <i class="ri-alarm-warning-line mr-1"></i>Pengingat Jatuh Tempo
                    </button>
                    <button type="button" id="ops-refresh-btn" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors">
                        <i class="ri-refresh-line mr-1"></i>Segarkan
                    </button>
                </div>
            </div>

            <div id="ops-kpi-grid" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl grid grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800 shrink-0 overflow-hidden"></div>

            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800 shrink-0" id="ops-tabs-bar"></div>

            <div id="ops-tab-body" class="flex-1 min-h-0 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
                <div class="py-12 text-center text-xs text-slate-400"><i class="ri-loader-4-line animate-spin text-xl block mb-2"></i>Memuat data operasional...</div>
            </div>
        </div>
    `;

    container.querySelector('#ops-due-rem-btn')?.addEventListener('click', async () => {
        const { openDueRemindersModal } = await import('../core/due-reminders-panel.js');
        openDueRemindersModal();
    });
    container.addEventListener('click', handleContainerClick);
    await loadOverview(container);
}

async function loadOverview(container) {
    const refreshBtn = container.querySelector('#ops-refresh-btn');
    if (refreshBtn) App.btnLoading(refreshBtn, true);
    try {
        const res = await App.api('/ops-monitor?tab=overview');
        opsData = res.data;
        renderKpis(container);
        renderTabs(container);
        renderTabBody(container);
    } catch (e) {
        const body = container.querySelector('#ops-tab-body');
        if (body) body.innerHTML = `<div class="py-10 text-center text-xs text-rose-500">${App.escapeHtml(e.message || 'Gagal memuat monitor operasional')}</div>`;
    } finally {
        if (refreshBtn) App.btnLoading(refreshBtn, false);
    }
}

function renderKpis(container) {
    const kpi = opsData?.kpi || {};
    const cards = [
        { label: 'Sesi Aktif', val: kpi.active_sessions || 0, color: 'text-slate-900 dark:text-white', tab: 'sessions' },
        { label: 'Watchdog Alert', val: kpi.watchdog_issues || 0, color: (kpi.watchdog_issues || 0) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white', tab: 'watchdog' },
        { label: 'Outbox Gagal', val: kpi.outbox_failed || 0, color: (kpi.outbox_failed || 0) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white', tab: 'outbox' },
        { label: 'Anomali Keuangan', val: kpi.integrity_open || 0, color: (kpi.integrity_open || 0) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white', tab: 'integrity' },
        { label: 'Tagihan Berulang Due', val: kpi.recurring_due || 0, color: (kpi.recurring_due || 0) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white', hash: '#/recurring' }
    ];
    container.querySelector('#ops-kpi-grid').innerHTML = cards.map((c) => `
        <button type="button" ${c.hash ? `data-ops-hash="${c.hash}" title="Buka halaman Tagihan Berulang"` : `data-ops-tab="${c.tab}"`} class="text-left p-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
            <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1">
                <span>${c.label}</span>
                ${c.hash ? '<i class="ri-arrow-right-up-line text-xs text-slate-400"></i>' : ''}
            </div>
            <div class="text-xl font-black font-mono mt-1 ${c.color}">${c.val}</div>
        </button>
    `).join('');
}

function renderTabs(container) {
    const kpi = opsData?.kpi || {};
    const badges = {
        watchdog: kpi.watchdog_issues || 0,
        outbox: kpi.outbox_failed || 0,
        integrity: kpi.integrity_open || 0
    };
    container.querySelector('#ops-tabs-bar').innerHTML = TAB_LABELS.map((t) => {
        const active = t.id === currentTab;
        const cnt = badges[t.id] || 0;
        return `
            <button type="button" data-ops-tab="${t.id}" class="whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${active ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                <i class="${t.icon}"></i>
                <span>${t.label}</span>
                ${cnt > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}">${cnt}</span>` : ''}
            </button>
        `;
    }).join('');
}

function renderTabBody(container) {
    const el = container.querySelector('#ops-tab-body');
    if (!opsData || !el) return;
    if (currentTab === 'health') el.innerHTML = renderHealthTab(opsData.health);
    else if (currentTab === 'sessions') el.innerHTML = renderSessionsTab(opsData.sessions || []);
    else if (currentTab === 'watchdog') el.innerHTML = renderWatchdogTab(opsData.watchdog || {});
    else if (currentTab === 'outbox') el.innerHTML = renderOutboxTab(opsData.outbox || {});
    else if (currentTab === 'integrity') el.innerHTML = renderIntegrityTab(opsData.integrity || {});
}

function renderHealthTab(h) {
    if (!h) return '';
    const db = h.database || {};
    const st = h.storage || {};
    const php = h.php || {};
    const exts = Object.entries(php.extensions || {}).map(([k, ok]) => `
        <span class="px-2 py-1 rounded-lg text-[11px] font-mono font-bold ${ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'}">
            ${App.escapeHtml(k)}: ${ok ? 'OK' : 'MISSING'}
        </span>
    `).join('');

    return `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-600 dark:text-slate-300"><i class="ri-database-2-line mr-1 text-primary-500"></i>Database MySQL</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">ONLINE (${db.latency_ms || 0} ms)</span>
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Schema: <b class="text-slate-800 dark:text-slate-200 font-mono">${App.escapeHtml(db.name)}</b></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Versi: <b class="text-slate-800 dark:text-slate-200 font-mono">${App.escapeHtml(db.version)}</b></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Ukuran DB: <b class="text-slate-800 dark:text-slate-200 font-mono">${db.size_mb || 0} MB</b></div>
            </div>

            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-600 dark:text-slate-300"><i class="ri-hard-drive-2-line mr-1 text-indigo-500"></i>Penyimpanan & Cache</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${h.redis?.status === 'connected' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'}">${App.escapeHtml(h.redis?.label || '-')}</span>
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Disk Tersisa: <b class="text-slate-800 dark:text-slate-200 font-mono">${st.free_gb || 0} GB / ${st.total_gb || 0} GB (${st.used_pct || 0}% terpakai)</b></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Folder Uploads: <b class="text-slate-800 dark:text-slate-200 font-mono">${st.uploads_mb || 0} MB</b></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Folder Backups: <b class="text-slate-800 dark:text-slate-200 font-mono">${st.backups_mb || 0} MB</b></div>
            </div>

            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-600 dark:text-slate-300"><i class="ri-terminal-box-line mr-1 text-amber-500"></i>PHP Runtime & Migrasi</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">PHP ${App.escapeHtml(php.version)}</span>
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Memory / Timeout: <b class="text-slate-800 dark:text-slate-200 font-mono">${App.escapeHtml(php.memory_limit)} / ${App.escapeHtml(php.max_execution_time)}s</b></div>
                <div class="text-xs text-slate-500 dark:text-slate-400">Migrasi Terakhir: <b class="text-slate-800 dark:text-slate-200 font-mono">${App.escapeHtml(h.cron?.last_migration?.filename || '-')}</b></div>
                <div class="flex flex-wrap gap-1.5 pt-1">${exts}</div>
            </div>
        </div>
        ${renderHealthExtrasHtml(h)}
    `;
}

function renderSessionsTab(items) {
    return `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs text-slate-500 dark:text-slate-400">Daftar sesi login admin yang tercatat di server. Pencabutan sesi langsung memutus akses pada request berikutnya.</p>
                <button type="button" id="ops-revoke-others-btn" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold">
                    <i class="ri-logout-box-r-line mr-1"></i>Cabut Semua Sesi Lain
                </button>
            </div>
            <div class="overflow-x-auto">
                <table class="data-table w-full text-xs text-left border-collapse">
                    <thead class="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
                        <tr>
                            <th class="py-2.5 px-3">Pengguna</th>
                            <th class="py-2.5 px-3">Perangkat & IP</th>
                            <th class="py-2.5 px-3">Aktivitas Terakhir</th>
                            <th class="py-2.5 px-3">Status</th>
                            <th class="py-2.5 px-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        ${items.length ? items.map((s) => `
                            <tr>
                                <td class="py-2.5 px-3">
                                    <div class="font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(s.nama_lengkap || s.username || '-')}</div>
                                    <div class="text-[11px] text-slate-400">@${App.escapeHtml(s.username || '-')} · ${App.escapeHtml(s.nama_role || '-')}</div>
                                </td>
                                <td class="py-2.5 px-3">
                                    <div class="text-slate-700 dark:text-slate-300 font-medium">${App.escapeHtml(summarizeUa(s.user_agent))}</div>
                                    <div class="text-[11px] font-mono text-slate-400">${App.escapeHtml(s.ip_address || '-')} (${App.escapeHtml(s.session_mask)})</div>
                                </td>
                                <td class="py-2.5 px-3 whitespace-nowrap font-mono text-slate-500 dark:text-slate-400">${App.formatDateTime(s.last_activity)}</td>
                                <td class="py-2.5 px-3 whitespace-nowrap">
                                    ${Number(s.is_current) === 1
                                        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">Sesi Ini</span>'
                                        : (Number(s.is_revoked) === 1
                                            ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Dicabut</span>'
                                            : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Aktif</span>')}
                                </td>
                                <td class="py-2.5 px-3 text-right whitespace-nowrap">
                                    ${Number(s.is_current) === 0 && Number(s.is_revoked) === 0
                                        ? `<button type="button" data-revoke-session="${s.id}" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold">Cabut</button>`
                                        : '<span class="text-slate-400">-</span>'}
                                </td>
                            </tr>
                        `).join('') : '<tr><td colspan="5" class="py-8 text-center text-slate-400">Belum ada catatan sesi.</td></tr>'}
                    </tbody>
                </table>
            </div>
            ${renderSessionsExtrasHtml(opsData?.portal_security)}
        </div>
    `;
}

function renderWatchdogTab(w) {
    const items = w.items || [];
    return `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs text-slate-500 dark:text-slate-400">Pemantauan status HTTP dan masa berlaku SSL domain/aplikasi klien aktif.</p>
                <button type="button" id="ops-scan-all-btn" class="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold">
                    <i class="ri-radar-line mr-1"></i>Pindai Semua Sekarang
                </button>
            </div>
            <div class="overflow-x-auto">
                <table class="data-table w-full text-xs text-left border-collapse">
                    <thead class="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
                        <tr>
                            <th class="py-2.5 px-3">Aset / Klien</th>
                            <th class="py-2.5 px-3">Domain / URL</th>
                            <th class="py-2.5 px-3">Uptime & Latensi</th>
                            <th class="py-2.5 px-3">Masa Berlaku SSL</th>
                            <th class="py-2.5 px-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        ${items.length ? items.map((it) => {
                            const st = it.uptime_status || 'unknown';
                            const badgeCls = st === 'online'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : (st === 'down' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300');
                            const sslWarn = it.ssl_days_left !== null && Number(it.ssl_days_left) <= 14;
                            return `
                                <tr>
                                    <td class="py-2.5 px-3">
                                        <div class="font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(it.nama_aset)}</div>
                                        <div class="text-[11px] text-slate-400">${App.escapeHtml(it.client_nama || '-')}</div>
                                    </td>
                                    <td class="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">${App.escapeHtml(it.domain_name || it.app_url || '-')}</td>
                                    <td class="py-2.5 px-3 whitespace-nowrap">
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">${App.escapeHtml(st.toUpperCase())}${it.http_status_code ? ' (' + it.http_status_code + ')' : ''}</span>
                                        <span class="text-[11px] font-mono text-slate-400 ml-1">${it.response_time_ms ? it.response_time_ms + ' ms' : ''}</span>
                                    </td>
                                    <td class="py-2.5 px-3 whitespace-nowrap font-mono ${sslWarn ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-600 dark:text-slate-300'}">
                                        ${it.ssl_valid_until ? `${App.formatDate(it.ssl_valid_until)} (${it.ssl_days_left} hr)` : '-'}
                                    </td>
                                    <td class="py-2.5 px-3 text-right whitespace-nowrap">
                                        <button type="button" data-scan-sla="${it.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold">Cek</button>
                                    </td>
                                </tr>
                            `;
                        }).join('') : '<tr><td colspan="5" class="py-8 text-center text-slate-400">Belum ada domain SLA aktif untuk dipantau.</td></tr>'}
                    </tbody>
                </table>
            </div>
            ${renderSessionsExtrasHtml(opsData?.portal_security)}
        </div>
    `;
}

function renderOutboxTab(o) {
    const emails = o.emails || [];
    const webhooks = o.webhooks || [];
    const deploys = o.deploys || [];
    if (!emails.length && !webhooks.length && !deploys.length) {
        return '<div class="py-10 text-center text-xs text-emerald-600 dark:text-emerald-400 font-bold"><i class="ri-checkbox-circle-line text-2xl block mb-2"></i>Semua pengiriman Email, Webhook, dan Deploy berjalan lancar tanpa kegagalan.</div>';
    }
    return `
        <div class="space-y-5">
            ${webhooks.length ? `
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Webhook Gagal (${webhooks.length})</h3>
                    <div class="space-y-2">
                        ${webhooks.map((w) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="text-xs font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(w.webhook_nama || 'Webhook')} · <span class="font-mono text-amber-600 dark:text-amber-400">${App.escapeHtml(w.event_name)}</span></div>
                                    <div class="text-[11px] text-slate-500 truncate">${App.escapeHtml(w.target_url || '-')} · HTTP ${App.escapeHtml(String(w.response_code || 0))}</div>
                                </div>
                                <button type="button" data-retry-webhook="${w.id}" class="shrink-0 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-bold"><i class="ri-refresh-line mr-1"></i>Kirim Ulang</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${emails.length ? `
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Email SMTP Gagal (${emails.length})</h3>
                    <div class="space-y-2">
                        ${emails.map((em) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(em.subject)}</span>
                                    <span class="text-[11px] font-mono text-slate-400 whitespace-nowrap">${App.formatDateTime(em.created_at)}</span>
                                </div>
                                <div class="text-[11px] text-slate-500">Tujuan: ${App.escapeHtml(em.recipient_email)}</div>
                                <div class="text-[11px] text-rose-600 dark:text-rose-400 mt-1">${App.escapeHtml(em.error_message || 'Gagal terhubung ke SMTP')}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${deploys.length ? `
                <div>
                    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Deploy app-git Gagal (${deploys.length})</h3>
                    <div class="space-y-2">
                        ${deploys.map((d) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(d.nama_proyek || 'Proyek')} (${App.escapeHtml(d.branch || '-')})</span>
                                    <span class="text-[11px] font-mono text-slate-400 whitespace-nowrap">${App.formatDateTime(d.created_at)}</span>
                                </div>
                                <div class="text-[11px] text-rose-600 dark:text-rose-400 font-mono mt-1 line-clamp-2">${App.escapeHtml(d.output_log || '-')}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function renderIntegrityTab(ig) {
    const items = ig.items || [];
    if (!items.length) {
        return '<div class="py-10 text-center text-xs text-emerald-600 dark:text-emerald-400 font-bold"><i class="ri-shield-check-line text-2xl block mb-2"></i>Tidak ditemukan anomali integritas faktur, pembayaran, maupun jurnal akuntansi.</div>';
    }
    return `
        <div class="space-y-2.5">
            ${items.map((it) => {
                const resolved = Number(it.is_resolved) === 1;
                const lvlCls = it.tingkat === 'critical'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
                return `
                    <div class="p-3.5 rounded-2xl border ${resolved ? 'border-slate-200/70 dark:border-slate-800/70 opacity-65' : 'border-slate-200 dark:border-slate-800'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="min-w-0 space-y-1">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${lvlCls}">${App.escapeHtml(it.tingkat.toUpperCase())}</span>
                                <span class="text-xs font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(it.judul)}</span>
                                ${resolved ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Ditinjau</span>' : ''}
                            </div>
                            <div class="text-xs text-slate-500 dark:text-slate-400">${App.escapeHtml(it.deskripsi)}</div>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            ${!resolved && it.kategori === 'missing_journal' && it.ref_type && it.ref_id ? `<button type="button" data-auto-journal="${App.escapeHtml(it.ref_type)}:${it.ref_id}" class="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">Buat Jurnal Otomatis</button>` : ''}
                            <a href="${App.escapeHtml(it.tautan)}" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold">Buka Modul</a>
                            <button type="button" data-toggle-anomaly="${App.escapeHtml(it.anomaly_key)}" data-anomaly-cat="${App.escapeHtml(it.kategori)}" class="px-2.5 py-1.5 rounded-xl ${resolved ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'} text-xs font-bold">
                                ${resolved ? 'Buka Kembali' : 'Tandai Ditinjau'}
                            </button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

async function handleContainerClick(e) {
    const container = e.currentTarget;
    const hashBtn = e.target.closest('[data-ops-hash]');
    if (hashBtn) {
        window.location.hash = hashBtn.dataset.opsHash;
        return;
    }

    const tabBtn = e.target.closest('[data-ops-tab]');
    if (tabBtn) {
        currentTab = tabBtn.dataset.opsTab;
        renderTabs(container);
        renderTabBody(container);
        return;
    }

    if (e.target.closest('#ops-refresh-btn')) {
        await loadOverview(container);
        return;
    }

    const revokeBtn = e.target.closest('[data-revoke-session]');
    if (revokeBtn) {
        const ok = await App.confirm('Cabut Sesi Pengguna?', 'Pengguna pada sesi ini akan langsung dikeluarkan saat mengakses sistem.', 'Ya, Cabut');
        if (!ok) return;
        App.btnLoading(revokeBtn, true);
        try {
            await App.api('/ops-monitor/sessions/revoke', { method: 'POST', body: { session_row_id: Number(revokeBtn.dataset.revokeSession) } });
            App.toast('Sesi berhasil dicabut', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal mencabut sesi', 'error');
        } finally {
            App.btnLoading(revokeBtn, false);
        }
        return;
    }

    const revokeAllBtn = e.target.closest('#ops-revoke-others-btn');
    if (revokeAllBtn) {
        const ok = await App.confirm('Cabut Semua Sesi Lain?', 'Seluruh sesi selain perangkat yang sedang Anda pakai akan diputus.', 'Cabut Semua');
        if (!ok) return;
        App.btnLoading(revokeAllBtn, true);
        try {
            await App.api('/ops-monitor/sessions/revoke-others', { method: 'POST' });
            App.toast('Seluruh sesi lain berhasil dicabut', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal mencabut sesi lain', 'error');
        } finally {
            App.btnLoading(revokeAllBtn, false);
        }
        return;
    }

    const scanAllBtn = e.target.closest('#ops-scan-all-btn');
    const scanOneBtn = e.target.closest('[data-scan-sla]');
    if (scanAllBtn || scanOneBtn) {
        const btn = scanAllBtn || scanOneBtn;
        App.btnLoading(btn, true);
        try {
            const slaId = scanOneBtn ? Number(scanOneBtn.dataset.scanSla) : 0;
            const res = await App.api('/ops-monitor/watchdog/scan', { method: 'POST', body: { sla_id: slaId } });
            App.toast(res.message || 'Pemindaian selesai', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal memindai target', 'error');
        } finally {
            App.btnLoading(btn, false);
        }
        return;
    }

    const retryWhBtn = e.target.closest('[data-retry-webhook]');
    if (retryWhBtn) {
        App.btnLoading(retryWhBtn, true);
        try {
            const res = await App.api('/ops-monitor/outbox/retry-webhook', { method: 'POST', body: { log_id: Number(retryWhBtn.dataset.retryWebhook) } });
            App.toast(res.message || 'Webhook dikirim ulang', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal mengirim ulang webhook', 'error');
        } finally {
            App.btnLoading(retryWhBtn, false);
        }
        return;
    }

    const anomBtn = e.target.closest('[data-toggle-anomaly]');
    if (anomBtn) {
        App.btnLoading(anomBtn, true);
        try {
            const res = await App.api('/ops-monitor/integrity/toggle-resolve', {
                method: 'POST',
                body: { anomaly_key: anomBtn.dataset.toggleAnomaly, kategori: anomBtn.dataset.anomalyCat }
            });
            App.toast(res.message || 'Status anomali diperbarui', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal memperbarui status anomali', 'error');
        } finally {
            App.btnLoading(anomBtn, false);
        }
        return;
    }

    const autoJrnBtn = e.target.closest('[data-auto-journal]');
    if (autoJrnBtn) {
        const [refType, refId] = String(autoJrnBtn.dataset.autoJournal || '').split(':');
        App.btnLoading(autoJrnBtn, true);
        try {
            const res = await App.api('/ops-monitor/integrity/auto-journal', {
                method: 'POST',
                body: { ref_type: refType, ref_id: Number(refId) }
            });
            App.toast(res.message || 'Jurnal otomatis berhasil dibuat', 'success');
            await loadOverview(container);
        } catch (err) {
            App.toast(err.message || 'Gagal membuat jurnal otomatis', 'error');
        } finally {
            App.btnLoading(autoJrnBtn, false);
        }
        return;
    }

    const testConnBtn = e.target.closest('[data-ops-test-conn]');
    if (testConnBtn) {
        App.btnLoading(testConnBtn, true);
        try {
            const res = await App.api('/ops-monitor/health/test-connection', {
                method: 'POST',
                body: { service: testConnBtn.dataset.opsTestConn }
            });
            const d = res?.data || {};
            const box = container.querySelector('#ops-conn-result');
            if (box) {
                box.className = `text-[11px] font-semibold mt-0.5 ${d.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;
                box.textContent = d.detail || '-';
            }
            App.toast(d.detail || 'Pengujian selesai', d.ok ? 'success' : 'warning');
        } finally {
            App.btnLoading(testConnBtn, false);
        }
        return;
    }

    const pruneLogBtn = e.target.closest('[data-ops-prune-logs]');
    if (pruneLogBtn) {
        const ok = await App.confirm('Bersihkan Log Lama?', 'Data log yang melewati batas retensi akan dihapus permanen.', 'Ya, Bersihkan');
        if (!ok) return;
        App.btnLoading(pruneLogBtn, true);
        try {
            const res = await App.api('/ops-monitor/health/prune-logs', {
                method: 'POST',
                body: { target: pruneLogBtn.dataset.opsPruneLogs }
            });
            App.toast(res.message || 'Log lama dibersihkan', 'success');
            await loadOverview(container);
        } finally {
            App.btnLoading(pruneLogBtn, false);
        }
        return;
    }

    const pruneBkBtn = e.target.closest('#ops-prune-backups-btn');
    if (pruneBkBtn) {
        const ok = await App.confirm('Sisakan 10 Backup Terbaru?', 'Arsip backup SQL selain 10 file terbaru akan dihapus dari folder backups/.', 'Ya, Bersihkan');
        if (!ok) return;
        App.btnLoading(pruneBkBtn, true);
        try {
            const res = await App.api('/ops-monitor/storage/prune-backups', { method: 'POST', body: { keep: 10 } });
            App.toast(res.message || 'Backup lama dibersihkan', 'success');
            await loadOverview(container);
        } finally {
            App.btnLoading(pruneBkBtn, false);
        }
        return;
    }

    const cleanOrphBtn = e.target.closest('#ops-clean-orphans-btn');
    if (cleanOrphBtn) {
        const paths = (opsData?.health?.storage_detail?.orphans || []).map((o) => o.path);
        if (!paths.length) return;
        const ok = await App.confirm(`Hapus ${paths.length} File Yatim?`, 'File di uploads/ yang tidak tertaut ke data mana pun akan dihapus.', 'Hapus Semua');
        if (!ok) return;
        App.btnLoading(cleanOrphBtn, true);
        try {
            const res = await App.api('/ops-monitor/storage/clean-orphans', { method: 'POST', body: { paths } });
            App.toast(res.message || 'File yatim dibersihkan', 'success');
            await loadOverview(container);
        } finally {
            App.btnLoading(cleanOrphBtn, false);
        }
        return;
    }

    const unlockIpBtn = e.target.closest('[data-unlock-ip]');
    if (unlockIpBtn) {
        App.btnLoading(unlockIpBtn, true);
        try {
            const res = await App.api('/ops-monitor/sessions/unlock-ip', {
                method: 'POST',
                body: { ip_address: unlockIpBtn.dataset.unlockIp }
            });
            App.toast(res.message || 'Blokir IP dibuka', 'success');
            await loadOverview(container);
        } finally {
            App.btnLoading(unlockIpBtn, false);
        }
    }
}
