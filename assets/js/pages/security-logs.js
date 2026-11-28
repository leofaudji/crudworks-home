// assets/js/pages/security-logs.js — Menu Log Keamanan & Error Aplikasi
import { App } from '../app.js';

let state = { page: 1, perPage: 15, kategori: '', tingkat: '', resolved: '', search: '' };
let cachedRows = [];

const KAT_META = {
    app_error: { label: 'Error Aplikasi', cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800', icon: 'ri-bug-line' },
    brute_force: { label: 'Brute Force', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800', icon: 'ri-shield-flash-line' },
    security_violation: { label: 'Pelanggaran Keamanan', cls: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-violet-200 dark:border-violet-800', icon: 'ri-lock-password-line' }
};

const LVL_META = {
    critical: 'bg-rose-600 text-white',
    warning: 'bg-amber-500 text-white',
    info: 'bg-sky-500 text-white'
};

export async function init(container) {
    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Log Keamanan &amp; Error Aplikasi</h1>
                    <p class="text-sm text-slate-500 dark:text-slate-400">Pemantauan terpusat exception aplikasi, percobaan brute force, penolakan CSRF, dan pelanggaran akses.</p>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" id="btn-clear-resolved-sec" class="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition">
                        <i class="ri-delete-bin-6-line text-rose-500"></i>
                        <span>Bersihkan yang Selesai</span>
                    </button>
                    <button type="button" id="btn-refresh-sec-logs" class="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition">
                        <i class="ri-refresh-line"></i>
                        <span>Muat Ulang</span>
                    </button>
                </div>
            </div>

            <!-- Summary Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div class="text-[11px] font-bold uppercase text-slate-400">Belum Ditangani</div>
                    <div id="sec-sum-open" class="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">0</div>
                </div>
                <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div class="text-[11px] font-bold uppercase text-rose-500">Error Aplikasi</div>
                    <div id="sec-sum-err" class="text-2xl font-black font-mono text-rose-600 dark:text-rose-400 mt-1">0</div>
                </div>
                <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div class="text-[11px] font-bold uppercase text-amber-500">Brute Force</div>
                    <div id="sec-sum-bf" class="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">0</div>
                </div>
                <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div class="text-[11px] font-bold uppercase text-violet-500">Pelanggaran Keamanan</div>
                    <div id="sec-sum-sec" class="text-2xl font-black font-mono text-violet-600 dark:text-violet-400 mt-1">0</div>
                </div>
            </div>

            <!-- Filters -->
            <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2">
                    <select id="sec-filter-kat" class="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold">
                        <option value="">Semua Kategori</option>
                        <option value="app_error">Error Aplikasi</option>
                        <option value="brute_force">Brute Force</option>
                        <option value="security_violation">Pelanggaran Keamanan</option>
                    </select>
                    <select id="sec-filter-lvl" class="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold">
                        <option value="">Semua Tingkat</option>
                        <option value="critical">Critical</option>
                        <option value="warning">Warning</option>
                        <option value="info">Info</option>
                    </select>
                    <select id="sec-filter-res" class="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold">
                        <option value="">Semua Status</option>
                        <option value="0">Belum Ditangani</option>
                        <option value="1">Sudah Selesai</option>
                    </select>
                </div>
                <div class="relative w-full sm:w-64">
                    <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input type="text" id="sec-search" placeholder="Cari endpoint, pesan, atau IP..."
                        class="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500">
                </div>
            </div>

            <!-- Table -->
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                <div class="overflow-x-auto">
                    <table class="w-full text-xs text-left">
                        <thead class="bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th class="py-3.5 px-5">Waktu</th>
                                <th class="py-3.5 px-4">Kategori &amp; Tingkat</th>
                                <th class="py-3.5 px-4">Endpoint &amp; Pesan</th>
                                <th class="py-3.5 px-4">IP / Aktor</th>
                                <th class="py-3.5 px-4">Status</th>
                                <th class="py-3.5 px-5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="sec-logs-tbody" class="divide-y divide-slate-100 dark:divide-slate-800">
                            <tr><td colspan="6" class="py-10 text-center text-slate-400">Memuat log keamanan &amp; error...</td></tr>
                        </tbody>
                    </table>
                </div>
                <div id="sec-logs-pagination" class="px-5 py-3 border-t border-slate-100 dark:border-slate-800"></div>
            </div>
        </div>
    `;

    const reload = () => { state.page = 1; loadLogs(); };
    container.querySelector('#sec-filter-kat')?.addEventListener('change', (e) => { state.kategori = e.target.value; reload(); });
    container.querySelector('#sec-filter-lvl')?.addEventListener('change', (e) => { state.tingkat = e.target.value; reload(); });
    container.querySelector('#sec-filter-res')?.addEventListener('change', (e) => { state.resolved = e.target.value; reload(); });
    container.querySelector('#sec-search')?.addEventListener('input', App.debounce((e) => { state.search = e.target.value.trim(); reload(); }, 300));
    container.querySelector('#btn-refresh-sec-logs')?.addEventListener('click', () => loadLogs());
    container.querySelector('#btn-clear-resolved-sec')?.addEventListener('click', async () => {
        const ok = await App.confirm('Hapus permanen seluruh log yang sudah ditandai selesai?', 'Bersihkan Log');
        if (!ok) return;
        const res = await App.api('security-logs/clear-resolved', { method: 'POST' });
        if (res?.success) {
            App.toast(res.message || 'Log selesai dibersihkan', 'success');
            loadLogs();
        }
    });

    await loadLogs();
}

async function loadLogs() {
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
    document.getElementById('sec-sum-open').textContent = Number(sum.total_unresolved || 0);
    document.getElementById('sec-sum-err').textContent = Number(sum.open_app_error || 0);
    document.getElementById('sec-sum-bf').textContent = Number(sum.open_brute_force || 0);
    document.getElementById('sec-sum-sec').textContent = Number(sum.open_security_violation || 0);

    cachedRows = res.data || [];
    if (!cachedRows.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-12 text-center text-slate-400">Belum ada catatan error atau insiden keamanan.</td></tr>`;
    } else {
        tbody.innerHTML = cachedRows.map((r) => {
            const km = KAT_META[r.kategori] || KAT_META.app_error;
            const lm = LVL_META[r.tingkat] || LVL_META.warning;
            const resolved = Number(r.is_resolved) === 1;
            return `
                <tr class="${resolved ? 'opacity-60' : ''} hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td class="py-3 px-5 font-mono text-[11px] text-slate-500 whitespace-nowrap">${App.escapeHtml(r.created_at || '-')}</td>
                    <td class="py-3 px-4 whitespace-nowrap">
                        <div class="flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 ${km.cls}"><i class="${km.icon}"></i>${km.label}</span>
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${lm}">${App.escapeHtml(r.tingkat)}</span>
                        </div>
                    </td>
                    <td class="py-3 px-4 max-w-xs">
                        <div class="font-mono font-bold text-slate-800 dark:text-slate-200 truncate" title="${App.escapeHtml(r.endpoint)}">${App.escapeHtml(r.endpoint || '-')}</div>
                        <div class="text-slate-500 dark:text-slate-400 truncate" title="${App.escapeHtml(r.pesan)}">${App.escapeHtml(r.pesan)}</div>
                    </td>
                    <td class="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                        <div class="text-slate-700 dark:text-slate-300">${App.escapeHtml(r.ip_address || '-')}</div>
                        <div class="text-slate-400 font-sans">${App.escapeHtml(r.username || 'Publik/Anonim')}</div>
                    </td>
                    <td class="py-3 px-4 whitespace-nowrap">
                        ${resolved
                            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 text-[10px] font-bold">Selesai</span>'
                            : '<span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 text-[10px] font-bold">Terbuka</span>'}
                    </td>
                    <td class="py-3 px-5 text-right whitespace-nowrap">
                        <div class="inline-flex items-center gap-1.5">
                            <button type="button" data-sec-detail="${r.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold" title="Lihat Detail Teknis" aria-label="Detail Log ${r.id}">Detail</button>
                            <button type="button" data-sec-resolve="${r.id}" class="px-2.5 py-1 rounded-lg ${resolved ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'} text-[11px] font-bold" title="${resolved ? 'Buka Kembali' : 'Tandai Selesai'}" aria-label="Toggle Selesai ${r.id}">
                                <i class="${resolved ? 'ri-arrow-go-back-line' : 'ri-check-line'}"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    tbody.querySelectorAll('[data-sec-detail]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = cachedRows.find((x) => Number(x.id) === Number(btn.dataset.secDetail));
            if (!row) return;
            App.openModal(`
                <div class="p-6 space-y-4 text-xs">
                    <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <h3 class="text-base font-bold text-slate-900 dark:text-white">Detail Log #${row.id}</h3>
                        <button type="button" onclick="App.closeModal()" class="text-slate-400 hover:text-slate-600" aria-label="Tutup"><i class="ri-close-line text-xl"></i></button>
                    </div>
                    <div class="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl">
                        <div><span class="text-slate-400 block">Endpoint</span><b class="font-mono">${App.escapeHtml(row.endpoint || '-')}</b></div>
                        <div><span class="text-slate-400 block">IP Address</span><b class="font-mono">${App.escapeHtml(row.ip_address || '-')}</b></div>
                        <div><span class="text-slate-400 block">Waktu</span><b class="font-mono">${App.escapeHtml(row.created_at || '-')}</b></div>
                        <div><span class="text-slate-400 block">Pengguna</span><b>${App.escapeHtml(row.nama_lengkap || row.username || 'Publik/Anonim')}</b></div>
                    </div>
                    <div>
                        <div class="font-bold text-slate-500 uppercase mb-1">Pesan Ringkas</div>
                        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200">${App.escapeHtml(row.pesan)}</div>
                    </div>
                    ${row.detail_teknis ? `
                        <div>
                            <div class="font-bold text-slate-500 uppercase mb-1">Detail Teknis</div>
                            <pre class="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] whitespace-pre-wrap overflow-x-auto">${App.escapeHtml(row.detail_teknis)}</pre>
                        </div>
                    ` : ''}
                    ${row.user_agent ? `<div class="text-[11px] text-slate-400 font-mono break-all">UA: ${App.escapeHtml(row.user_agent)}</div>` : ''}
                </div>
            `);
        });
    });

    tbody.querySelectorAll('[data-sec-resolve]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const resToggle = await App.api(`security-logs/${btn.dataset.secResolve}/resolve`, { method: 'POST' });
            if (resToggle?.success) {
                App.toast(resToggle.message || 'Status log diperbarui', 'success');
                loadLogs();
            }
        });
    });

    const pagEl = document.getElementById('sec-logs-pagination');
    if (pagEl && res.pagination) {
        App.renderPagination(pagEl, res.pagination, (p) => { state.page = p; loadLogs(); }, 'log');
    }
}
