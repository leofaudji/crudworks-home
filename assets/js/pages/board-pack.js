// ============================================
// PAKET LAPORAN DIREKSI BULANAN (#/board-pack)
// ============================================
let packData = null;

export async function init(container) {
    const curMonth = new Date().toISOString().slice(0, 7);

    container.innerHTML = `
        <div class="space-y-5 pb-24 animate-fadeIn">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Paket Laporan Direksi (Board Pack)</h1>
                    <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Ringkasan eksekutif bulanan siap cetak PDF: omzet, arus kas, aging piutang, proyek, tiket SLA &amp; keamanan.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <input type="month" id="bp-month" value="${curMonth}" class="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold">
                    <button type="button" id="bp-preview-btn" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold">
                        <i class="ri-eye-line mr-1 text-indigo-500"></i>Pratinjau PDF
                    </button>
                    <button type="button" id="bp-download-btn" class="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-sm">
                        <i class="ri-file-pdf-2-line mr-1"></i>Unduh Board Pack PDF
                    </button>
                </div>
            </div>

            <div id="bp-kpi-grid" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800 overflow-hidden"></div>
            <div id="bp-sections" class="space-y-4">
                <div class="py-12 text-center text-xs text-slate-400"><i class="ri-loader-4-line animate-spin text-xl block mb-2"></i>Menyusun laporan direksi...</div>
            </div>
        </div>
    `;

    const monthEl = container.querySelector('#bp-month');
    monthEl?.addEventListener('change', () => loadPack(container, monthEl.value));
    container.querySelector('#bp-preview-btn')?.addEventListener('click', (e) => buildBoardPackPdf('bloburl', e.currentTarget));
    container.querySelector('#bp-download-btn')?.addEventListener('click', (e) => buildBoardPackPdf('download', e.currentTarget));

    await loadPack(container, curMonth);
}

async function loadPack(container, month) {
    try {
        const res = await App.api(`/reports/board-pack?month=${encodeURIComponent(month)}`);
        packData = res?.data || null;
        renderPack(container);
    } catch (err) {
        container.querySelector('#bp-sections').innerHTML = `<div class="py-10 text-center text-xs text-rose-500">${App.escapeHtml(err.message || 'Gagal memuat Board Pack')}</div>`;
    }
}

function renderPack(container) {
    if (!packData) return;
    const s = packData.summary || {};
    const cards = [
        { label: 'Omzet Faktur', val: App.formatIDR(s.omzet_penjualan || 0), cls: 'text-slate-900 dark:text-white' },
        { label: 'Kas Masuk', val: App.formatIDR(s.kas_masuk || 0), cls: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Beban Operasional', val: App.formatIDR(s.beban_operasional || 0), cls: 'text-rose-600 dark:text-rose-400' },
        { label: 'Surplus Kas Bersih', val: App.formatIDR(s.surplus_kas_operasional || 0), cls: (s.surplus_kas_operasional || 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400' },
        { label: 'Piutang Aktif Total', val: App.formatIDR(s.total_piutang_aktif || 0), cls: (s.total_piutang_aktif || 0) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white' }
    ];
    container.querySelector('#bp-kpi-grid').innerHTML = cards.map((c) => `
        <div class="p-4 sm:p-5">
            <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${c.label}</div>
            <div class="text-lg sm:text-xl font-black font-mono mt-1.5 ${c.cls}">${c.val}</div>
        </div>
    `).join('');

    const aging = packData.aging || [];
    const projects = packData.projects || [];
    const sla = packData.sla_issues || [];

    container.querySelector('#bp-sections').innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Top 10 Piutang Berjalan</h3>
                <div class="overflow-x-auto">
                    <table class="w-full text-xs text-left">
                        <thead class="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
                            <tr><th class="py-2 px-3">Pelanggan</th><th class="py-2 px-3 text-right">Faktur</th><th class="py-2 px-3 text-right">Piutang</th></tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                            ${aging.length ? aging.map((a) => `
                                <tr>
                                    <td class="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">${App.escapeHtml(a.nama_perusahaan)}</td>
                                    <td class="py-2 px-3 text-right font-mono">${a.jml_faktur}</td>
                                    <td class="py-2 px-3 text-right font-mono font-bold text-amber-600">${App.formatIDR(a.total_piutang)}</td>
                                </tr>
                            `).join('') : '<tr><td colspan="3" class="py-6 text-center text-slate-400">Tidak ada piutang berjalan.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Ringkasan Operasional, SLA &amp; Keamanan</h3>
                <div class="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"><span class="text-slate-400 block">Tiket Masuk / Selesai</span><b class="font-mono text-sm text-slate-800 dark:text-white">${s.tiket_masuk || 0} / ${s.tiket_selesai || 0}</b></div>
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"><span class="text-slate-400 block">Log Keamanan Terbuka</span><b class="font-mono text-sm ${(s.security_open || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}">${s.security_open || 0}</b></div>
                </div>
                ${sla.length ? `
                    <div class="space-y-1.5">
                        ${sla.map((it) => `
                            <div class="p-2.5 rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 flex items-center justify-between text-xs">
                                <span class="font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(it.nama_aset)} (${App.escapeHtml(it.domain_name || '-')})</span>
                                <span class="font-mono text-[11px] font-bold text-rose-600">${it.uptime_status === 'down' ? 'DOWN' : `SSL ${it.ssl_days_left} hr`}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">Seluruh domain &amp; sertifikat SSL klien dalam kondisi sehat.</div>'}
            </div>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Portofolio Proyek Aktif &amp; Selesai</h3>
            <div class="overflow-x-auto">
                <table class="w-full text-xs text-left">
                    <thead class="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
                        <tr><th class="py-2 px-3">Proyek</th><th class="py-2 px-3">Klien</th><th class="py-2 px-3">Status</th><th class="py-2 px-3 text-right">Nilai Kontrak</th></tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        ${projects.length ? projects.map((p) => `
                            <tr>
                                <td class="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(p.nama_project)} <span class="font-mono text-slate-400">(${App.escapeHtml(p.kode_project)})</span></td>
                                <td class="py-2 px-3 text-slate-600 dark:text-slate-300">${App.escapeHtml(p.nama_perusahaan || '-')}</td>
                                <td class="py-2 px-3 whitespace-nowrap">${App.escapeHtml(p.status)}</td>
                                <td class="py-2 px-3 text-right font-mono font-bold">${App.formatIDR(p.nilai_project || 0)}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="4" class="py-6 text-center text-slate-400">Belum ada proyek aktif.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

async function buildBoardPackPdf(outputMode, btn) {
    if (!packData) return;
    App.btnLoading(btn, true);
    try {
        const s = packData.summary || {};
        const aging = packData.aging || [];
        const projects = packData.projects || [];
        const sla = packData.sla_issues || [];

        const pdfResult = await App.exportPdf({
            filename: `Board-Pack-${packData.month}.pdf`,
            title: `LAPORAN DIREKSI BULANAN (${packData.month})`,
            subtitle: `Periode ${App.formatDate(packData.period_start)} s/d ${App.formatDate(packData.period_end)}`,
            orientation: 'portrait',
            output: outputMode,
            showSignature: true,
            coverPage: {
                title: 'LAPORAN EKSEKUTIF BULANAN',
                subtitle: `Board Pack Direksi — ${packData.month}`,
                recipientLabel: 'disiapkan untuk:',
                recipientName: 'Direksi & Manajemen',
                docDate: packData.period_end || ''
            },
            summaryCards: [
                { label: 'Omzet Faktur', value: App.formatIDR(s.omzet_penjualan || 0), tone: 'indigo' },
                { label: 'Kas Masuk', value: App.formatIDR(s.kas_masuk || 0), tone: 'emerald' },
                { label: 'Beban Operasional', value: App.formatIDR(s.beban_operasional || 0), tone: 'rose' },
                { label: 'Piutang Aktif', value: App.formatIDR(s.total_piutang_aktif || 0), tone: 'amber' }
            ],
            sections: [
                {
                    title: '1. Daftar Piutang Berjalan Terbesar',
                    headers: ['Pelanggan', 'Jml Faktur', 'Maks Telat (Hari)', 'Total Piutang'],
                    rows: aging.map((a) => [a.nama_perusahaan, String(a.jml_faktur), String(a.max_hari_telat || 0), App.formatIDR(a.total_piutang)]),
                    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
                },
                {
                    title: '2. Portofolio Proyek Aktif & Selesai',
                    headers: ['Kode', 'Nama Proyek', 'Pelanggan', 'Status', 'Nilai Kontrak'],
                    rows: projects.map((p) => [p.kode_project, p.nama_project, p.nama_perusahaan || '-', p.status, App.formatIDR(p.nilai_project || 0)]),
                    columnStyles: { 4: { halign: 'right' } }
                },
                {
                    title: '3. Ringkasan Layanan, SLA & Keamanan',
                    headers: ['Indikator', 'Nilai / Keterangan'],
                    rows: [
                        ['Tiket Masuk / Selesai / Terbuka', `${s.tiket_masuk || 0} / ${s.tiket_selesai || 0} / ${s.tiket_terbuka || 0}`],
                        ['Domain Down / SSL <= 14 Hari', `${sla.length} layanan perlu perhatian`],
                        ['Log Keamanan & Error Terbuka', `${s.security_open || 0} catatan`]
                    ]
                }
            ]
        });

        if (outputMode === 'bloburl' && pdfResult) {
            App.openPdfModal(pdfResult, `Board Pack ${packData.month}`, `Board-Pack-${packData.month}.pdf`);
        }
    } finally {
        App.btnLoading(btn, false);
    }
}
