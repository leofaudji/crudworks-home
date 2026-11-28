// assets/js/pages/security-logs.js — Menu Log Keamanan & Error Aplikasi
import { App } from '../app.js';

let state = { page: 1, perPage: 15, kategori: '', tingkat: '', resolved: '', search: '' };
let cachedRows = [];

const KAT_META = {
    app_error: {
        label: 'Error Aplikasi',
        cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70',
        icon: 'ri-bug-line'
    },
    brute_force: {
        label: 'Brute Force',
        cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70',
        icon: 'ri-shield-flash-line'
    },
    security_violation: {
        label: 'Pelanggaran Keamanan',
        cls: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/70',
        icon: 'ri-lock-password-line'
    }
};

const LVL_META = {
    critical: { label: 'Critical', cls: 'bg-rose-600 text-white', dot: 'bg-rose-500' },
    warning: { label: 'Warning', cls: 'bg-amber-500 text-white', dot: 'bg-amber-500' },
    info: { label: 'Info', cls: 'bg-sky-500 text-white', dot: 'bg-sky-500' }
};

export async function init(container) {
    container.innerHTML = `
        <div class="space-y-5 pb-24 animate-fadeIn">
            <!-- Header -->
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-1">
                    <div class="flex items-center gap-2.5 flex-wrap">
                        <h1 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Log Keamanan &amp; Error Aplikasi</h1>
                        <span id="sec-live-badge" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>Memeriksa...
                        </span>
                    </div>
                    <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Pusat pemantauan exception sistem, percobaan brute force, penolakan CSRF, dan anomali akses.</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button type="button" id="btn-clear-resolved-sec" class="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition">
                        <i class="ri-delete-bin-6-line text-rose-500"></i>
                        <span>Bersihkan Selesai</span>
                    </button>
                    <button type="button" id="btn-refresh-sec-logs" class="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition">
                        <i class="ri-refresh-line"></i>
                        <span>Muat Ulang</span>
                    </button>
                </div>
            </div>

            <!-- Interactive KPI Summary Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button type="button" data-sec-kpi="open" class="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition group">
                    <div class="flex items-center justify-between">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Belum Ditangani</span>
                        <span class="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center group-hover:scale-105 transition"><i class="ri-alarm-warning-line text-base"></i></span>
                    </div>
                    <div id="sec-sum-open" class="text-2xl font-black font-mono text-slate-900 dark:text-white mt-2">0</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">Klik untuk filter terbuka</div>
                </button>
                <button type="button" data-sec-kpi="app_error" class="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-400 dark:hover:border-rose-700 transition group">
                    <div class="flex items-center justify-between">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Error Aplikasi</span>
                        <span class="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center group-hover:scale-105 transition"><i class="ri-bug-line text-base"></i></span>
                    </div>
                    <div id="sec-sum-err" class="text-2xl font-black font-mono text-rose-600 dark:text-rose-400 mt-2">0</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">Exception &amp; kegagalan API</div>
                </button>
                <button type="button" data-sec-kpi="brute_force" class="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-700 transition group">
                    <div class="flex items-center justify-between">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Brute Force</span>
                        <span class="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition"><i class="ri-shield-flash-line text-base"></i></span>
                    </div>
                    <div id="sec-sum-bf" class="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-2">0</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">Percobaan login berulang</div>
                </button>
                <button type="button" data-sec-kpi="security_violation" class="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-700 transition group">
                    <div class="flex items-center justify-between">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">Pelanggaran</span>
                        <span class="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center group-hover:scale-105 transition"><i class="ri-lock-password-line text-base"></i></span>
                    </div>
                    <div id="sec-sum-sec" class="text-2xl font-black font-mono text-violet-600 dark:text-violet-400 mt-2">0</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">CSRF, RBAC &amp; upload ditolak</div>
                </button>
            </div>

            <!-- Unified Filter Bar -->
            <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
                        <button type="button" data-sec-res-pill="" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition">Semua</button>
                        <button type="button" data-sec-res-pill="0" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition">Terbuka</button>
                        <button type="button" data-sec-res-pill="1" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition">Selesai</button>
                    </div>
                    <select id="sec-filter-kat" aria-label="Filter Kategori" class="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <option value="">Semua Kategori</option>
                        <option value="app_error">Error Aplikasi</option>
                        <option value="brute_force">Brute Force</option>
                        <option value="security_violation">Pelanggaran Keamanan</option>
                    </select>
                    <select id="sec-filter-lvl" aria-label="Filter Tingkat" class="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <option value="">Semua Tingkat</option>
                        <option value="critical">Critical</option>
                        <option value="warning">Warning</option>
                        <option value="info">Info</option>
                    </select>
                    <button type="button" id="sec-reset-filters" class="hidden px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                        <i class="ri-filter-off-line mr-1"></i>Reset
                    </button>
                </div>
                <div class="relative w-full lg:w-72">
                    <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input type="text" id="sec-search" placeholder="Cari endpoint, pesan, atau IP..."
                        class="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary-500">
                </div>
            </div>

            <!-- Table Card -->
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div class="overflow-x-auto">
                    <table class="w-full text-xs text-left">
                        <thead class="bg-slate-50/90 dark:bg-slate-800/70 text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th class="py-3.5 px-6">Waktu</th>
                                <th class="py-3.5 px-4">Kategori &amp; Tingkat</th>
                                <th class="py-3.5 px-4">Endpoint &amp; Pesan</th>
                                <th class="py-3.5 px-4">Sumber &amp; Aktor</th>
                                <th class="py-3.5 px-4">Status</th>
                                <th class="py-3.5 px-6 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="sec-logs-tbody" class="divide-y divide-slate-100 dark:divide-slate-800/80">
                            <tr><td colspan="6" class="py-12 text-center text-slate-400">Memuat log keamanan &amp; error...</td></tr>
                        </tbody>
                    </table>
                </div>
                <div id="sec-logs-pagination" class="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800"></div>
            </div>
        </div>
    `;

    bindEvents(container);
    syncFilterControls(container);
    await loadLogs(container);
}

function syncFilterControls(container) {
    container.querySelector('#sec-filter-kat').value = state.kategori;
    container.querySelector('#sec-filter-lvl').value = state.tingkat;
    container.querySelectorAll('[data-sec-res-pill]').forEach((btn) => {
        const active = btn.dataset.secResPill === state.resolved;
        btn.className = `px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
            active
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`;
    });
    const hasFilter = Boolean(state.kategori || state.tingkat || state.resolved || state.search);
    container.querySelector('#sec-reset-filters')?.classList.toggle('hidden', !hasFilter);
}

function bindEvents(container) {
    const reload = () => { state.page = 1; syncFilterControls(container); loadLogs(container); };

    container.addEventListener('click', async (e) => {
        const kpiBtn = e.target.closest('[data-sec-kpi]');
        if (kpiBtn) {
            const target = kpiBtn.dataset.secKpi;
            if (target === 'open') {
                state.kategori = '';
                state.resolved = '0';
            } else {
                state.kategori = state.kategori === target ? '' : target;
            }
            reload();
            return;
        }

        const pillBtn = e.target.closest('[data-sec-res-pill]');
        if (pillBtn) {
            state.resolved = pillBtn.dataset.secResPill;
            reload();
            return;
        }

        if (e.target.closest('#sec-reset-filters')) {
            state = { ...state, page: 1, kategori: '', tingkat: '', resolved: '', search: '' };
            const sInput = container.querySelector('#sec-search');
            if (sInput) sInput.value = '';
            reload();
            return;
        }

        const refreshBtn = e.target.closest('#btn-refresh-sec-logs');
        if (refreshBtn) {
            App.btnLoading(refreshBtn, true);
            try { await loadLogs(container); } finally { App.btnLoading(refreshBtn, false); }
            return;
        }

        const clearBtn = e.target.closest('#btn-clear-resolved-sec');
        if (clearBtn) {
            const ok = await App.confirm('Hapus permanen seluruh log yang sudah ditandai selesai?', 'Bersihkan Log Selesai');
            if (!ok) return;
            App.btnLoading(clearBtn, true);
            try {
                const res = await App.api('security-logs/clear-resolved', { method: 'POST' });
                if (res?.success) {
                    App.toast(res.message || 'Log selesai dibersihkan', 'success');
                    await loadLogs(container);
                }
            } finally {
                App.btnLoading(clearBtn, false);
            }
            return;
        }

        const detailBtn = e.target.closest('[data-sec-detail]');
        if (detailBtn) {
            const row = cachedRows.find((x) => Number(x.id) === Number(detailBtn.dataset.secDetail));
            if (row) openDetailModal(row, container);
            return;
        }

        const resolveBtn = e.target.closest('[data-sec-resolve]');
        if (resolveBtn) {
            App.btnLoading(resolveBtn, true);
            try {
                const resToggle = await App.api(`security-logs/${resolveBtn.dataset.secResolve}/resolve`, { method: 'POST' });
                if (resToggle?.success) {
                    App.toast(resToggle.message || 'Status log diperbarui', 'success');
                    await loadLogs(container);
                }
            } finally {
                App.btnLoading(resolveBtn, false);
            }
        }
    });

    container.querySelector('#sec-filter-kat')?.addEventListener('change', (e) => { state.kategori = e.target.value; reload(); });
    container.querySelector('#sec-filter-lvl')?.addEventListener('change', (e) => { state.tingkat = e.target.value; reload(); });
    container.querySelector('#sec-search')?.addEventListener('input', App.debounce((e) => { state.search = e.target.value.trim(); reload(); }, 300));
}

function openDetailModal(row, container) {
    const km = KAT_META[row.kategori] || KAT_META.app_error;
    const lm = LVL_META[row.tingkat] || LVL_META.warning;
    const resolved = Number(row.is_resolved) === 1;

    App.openModal(`
        <div class="flex flex-col max-h-[85vh]">
            <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div class="flex items-center gap-2.5">
                    <span class="px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${km.cls}"><i class="${km.icon}"></i>${km.label}</span>
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${lm.cls}">${lm.label}</span>
                    <span class="text-xs font-mono text-slate-400">#${row.id}</span>
                </div>
                <button type="button" onclick="App.closeModal()" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Tutup"><i class="ri-close-line text-xl"></i></button>
            </div>
            <div class="p-6 space-y-4 text-xs overflow-y-auto flex-1">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
                    <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Endpoint</span><b class="font-mono text-slate-800 dark:text-slate-100 break-all">${App.escapeHtml(row.endpoint || '-')}</b></div>
                    <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Alamat IP</span><b class="font-mono text-slate-800 dark:text-slate-100">${App.escapeHtml(row.ip_address || '-')}</b></div>
                    <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Waktu Kejadian</span><b class="font-mono text-slate-800 dark:text-slate-100">${App.formatDateTime(row.created_at)}</b></div>
                    <div><span class="text-[10px] uppercase font-bold text-slate-400 block">Pengguna</span><b class="text-slate-800 dark:text-slate-100">${App.escapeHtml(row.nama_lengkap || row.username || 'Publik / Anonim')}</b></div>
                </div>
                <div>
                    <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Pesan Ringkas</div>
                    <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-slate-800 dark:text-slate-200 leading-relaxed">${App.escapeHtml(row.pesan)}</div>
                </div>
                ${row.detail_teknis ? `
                    <div>
                        <div class="flex items-center justify-between mb-1.5">
                            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Detail Teknis / Trace</span>
                            <button type="button" id="sec-copy-trace" class="text-[11px] font-bold text-primary-600 dark:text-primary-400 hover:underline"><i class="ri-file-copy-line mr-1"></i>Salin</button>
                        </div>
                        <pre id="sec-trace-pre" class="p-3.5 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] whitespace-pre-wrap overflow-x-auto border border-slate-800">${App.escapeHtml(row.detail_teknis)}</pre>
                    </div>
                ` : ''}
                ${row.user_agent ? `<div class="text-[11px] text-slate-400 font-mono break-all pt-1">User-Agent: ${App.escapeHtml(row.user_agent)}</div>` : ''}
            </div>
            <div class="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0 bg-slate-50/70 dark:bg-slate-900">
                <button type="button" onclick="App.closeModal()" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold">Tutup</button>
                <button type="button" id="sec-modal-resolve-btn" class="px-4 py-2 rounded-xl ${resolved ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300' : 'bg-emerald-600 hover:bg-emerald-700 text-white'} text-xs font-bold">
                    <i class="${resolved ? 'ri-arrow-go-back-line' : 'ri-check-double-line'} mr-1"></i>${resolved ? 'Buka Kembali' : 'Tandai Selesai'}
                </button>
            </div>
        </div>
    `);

    document.getElementById('sec-copy-trace')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(row.detail_teknis || '');
        App.toast('Detail teknis disalin ke clipboard', 'success');
    });
    document.getElementById('sec-modal-resolve-btn')?.addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        App.btnLoading(btn, true);
        try {
            const resToggle = await App.api(`security-logs/${row.id}/resolve`, { method: 'POST' });
            if (resToggle?.success) {
                App.closeModal();
                App.toast(resToggle.message || 'Status log diperbarui', 'success');
                await loadLogs(container);
            }
        } finally {
            App.btnLoading(btn, false);
        }
    });
}

async function loadLogs(container) {
    const tbody = document.getElementById('sec-logs-tbody');
    if (!tbody) return;

    const qs = new URLSearchParams({
        page: state.page,
        per_page: state.perPage,
        kategori: state.kategori,
        tingkat: state.tingkat,
        resolved: state.resolved,
        search: state.search
    }).toString();

    const res = await App.api(`security-logs?${qs}`, { cache: false });
    if (!res || !res.success) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-rose-500">Gagal memuat log keamanan &amp; error.</td></tr>`;
        return;
    }

    const sum = res.summary || {};
    const openTotal = Number(sum.total_unresolved || 0);
    document.getElementById('sec-sum-open').textContent = openTotal;
    document.getElementById('sec-sum-err').textContent = Number(sum.open_app_error || 0);
    document.getElementById('sec-sum-bf').textContent = Number(sum.open_brute_force || 0);
    document.getElementById('sec-sum-sec').textContent = Number(sum.open_security_violation || 0);

    const liveBadge = document.getElementById('sec-live-badge');
    if (liveBadge) {
        liveBadge.className = openTotal > 0
            ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
        liveBadge.innerHTML = openTotal > 0
            ? `<span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>${openTotal} Perlu Tinjauan`
            : '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Semua Terkendali';
    }

    cachedRows = res.data || [];
    if (!cachedRows.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-14 text-center text-slate-400"><i class="ri-shield-check-line text-3xl text-emerald-500/70 block mb-2"></i>Tidak ada catatan log yang sesuai filter saat ini.</td></tr>`;
    } else {
        tbody.innerHTML = cachedRows.map((r) => {
            const km = KAT_META[r.kategori] || KAT_META.app_error;
            const lm = LVL_META[r.tingkat] || LVL_META.warning;
            const resolved = Number(r.is_resolved) === 1;
            return `
                <tr class="${resolved ? 'opacity-60' : ''} hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-6 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <div class="inline-flex items-center gap-2">
                            <span class="w-2 h-2 rounded-full ${resolved ? 'bg-slate-300 dark:bg-slate-700' : lm.dot}"></span>
                            <span>${App.formatDateTime(r.created_at)}</span>
                        </div>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                        <div class="inline-flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${km.cls}"><i class="${km.icon}"></i>${km.label}</span>
                            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${lm.cls}">${lm.label}</span>
                        </div>
                    </td>
                    <td class="py-3.5 px-4 max-w-xs">
                        <div class="font-mono font-bold text-slate-800 dark:text-slate-100 truncate" title="${App.escapeHtml(r.endpoint)}">${App.escapeHtml(r.endpoint || '-')}</div>
                        <div class="text-slate-500 dark:text-slate-400 truncate mt-0.5" title="${App.escapeHtml(r.pesan)}">${App.escapeHtml(r.pesan)}</div>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap font-mono text-[11px]">
                        <div class="text-slate-700 dark:text-slate-300">${App.escapeHtml(r.ip_address || '-')}</div>
                        <div class="text-slate-400 font-sans">${App.escapeHtml(r.username || 'Publik/Anonim')}</div>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                        ${resolved
                            ? '<span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200/70 dark:border-emerald-800/60">Selesai</span>'
                            : '<span class="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-[10px] font-bold border border-rose-200/70 dark:border-rose-800/60">Terbuka</span>'}
                    </td>
                    <td class="py-3.5 px-6 text-right whitespace-nowrap">
                        <div class="inline-flex items-center gap-1.5">
                            <button type="button" data-sec-detail="${r.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition" title="Lihat Detail Teknis" aria-label="Detail Log ${r.id}">Detail</button>
                            <button type="button" data-sec-resolve="${r.id}" class="px-2.5 py-1 rounded-lg ${resolved ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300'} text-[11px] font-bold transition" title="${resolved ? 'Buka Kembali' : 'Tandai Selesai'}" aria-label="Toggle Selesai ${r.id}">
                                <i class="${resolved ? 'ri-arrow-go-back-line' : 'ri-check-line'}"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    const pagEl = document.getElementById('sec-logs-pagination');
    if (pagEl && res.pagination) {
        App.renderPagination(pagEl, res.pagination, (p) => { state.page = p; loadLogs(container); }, 'log');
    }
}
