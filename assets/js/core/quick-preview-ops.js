// assets/js/core/quick-preview-ops.js — Slide-Over Quick Preview Drawers (Kontrak, Recurring, SLA/Domain, Aset)

function renderKvRow(label, value, mono = false) {
    if (value === null || value === undefined || value === '') return '';
    return `<div class="flex justify-between gap-3"><span class="text-slate-500">${label}</span><span class="${mono ? 'font-mono ' : ''}font-semibold text-slate-800 dark:text-slate-200 text-right">${value}</span></div>`;
}

export function showContractQuickDrawer(ct, opts = {}) {
    const isSigned = Number(ct.is_signed || 0) === 1 || ct.status === 'ditandatangani';
    const clientName = ct.client_nama || ct.nama_perusahaan || '-';
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(ct.judul_kontrak || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(clientName)} ${ct.nama_project ? `· ${App.escapeHtml(ct.nama_project)}` : ''}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    ${renderKvRow('Nomor Kontrak', App.escapeHtml(ct.nomor_kontrak || '-'), true)}
                    ${renderKvRow('Periode', `${App.formatDate(ct.tanggal_mulai)} — ${ct.tanggal_selesai ? App.formatDate(ct.tanggal_selesai) : 'Selesai Pekerjaan'}`, true)}
                    ${renderKvRow('Masa Garansi', ct.garansi_hari ? `${Number(ct.garansi_hari)} Hari` : '-')}
                    ${renderKvRow('Tanda Tangan', isSigned ? `Sah (${App.formatDate(ct.signed_at || ct.updated_at)})` : 'Belum Ditandatangani')}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Nilai Kontrak</span>
                    <span class="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums">${App.formatIDR(ct.nilai_kontrak || 0)}</span>
                </div>
            </div>
            ${ct.ruang_lingkup ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Ruang Lingkup</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line max-h-40 overflow-y-auto">${App.escapeHtml(ct.ruang_lingkup)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            ${opts.onPdf ? `<button type="button" id="qp-contract-pdf" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-file-pdf-2-line text-rose-500"></i><span>PDF SPK</span></button>` : ''}
            ${opts.onDetail ? `<button type="button" id="qp-contract-detail" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-article-line text-indigo-500"></i><span>Lihat Pasal</span></button>` : ''}
            ${opts.onEdit && !isSigned ? `<button type="button" id="qp-contract-edit" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Kontrak</span></button>` : ''}
        </div>
    `;
    App.openDrawer(`Kontrak ${App.escapeHtml(ct.nomor_kontrak || '')}`, bodyHtml, footerHtml, App.renderStatusBadge(ct.status || 'draft', 'contract'));
    if (opts.onPdf) document.getElementById('qp-contract-pdf')?.addEventListener('click', () => { App.closeDrawer(); opts.onPdf(ct.id); });
    if (opts.onDetail) document.getElementById('qp-contract-detail')?.addEventListener('click', () => { App.closeDrawer(); opts.onDetail(ct.id); });
    if (opts.onEdit) document.getElementById('qp-contract-edit')?.addEventListener('click', () => { App.closeDrawer(); opts.onEdit(ct.id); });
}

export function showRecurringQuickDrawer(rec) {
    let items = [];
    try {
        items = Array.isArray(rec.items) ? rec.items : JSON.parse(rec.data_items_json || '[]');
    } catch {
        items = [];
    }
    const subtotal = items.reduce((s, it) => s + (Number(it.kuantitas || 1) * Number(it.harga_satuan || 0)), 0);
    const totalEst = subtotal + (subtotal * (Number(rec.pajak_persen || 0) / 100));
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(rec.judul || rec.nama_paket || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(rec.client_nama || rec.nama_perusahaan || '-')} ${rec.nama_project ? `· ${App.escapeHtml(rec.nama_project)}` : ''}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    ${renderKvRow('Frekuensi', `${App.escapeHtml(String(rec.frekuensi || 'bulanan').toUpperCase())} (Tgl ${App.escapeHtml(String(rec.hari_tagihan || 1))})`, true)}
                    ${renderKvRow('Tagihan Berikutnya', App.formatDate(rec.berikutnya_dibuat_at || rec.tanggal_berikutnya), true)}
                    ${renderKvRow('Pajak', `${Number(rec.pajak_persen || 0)}%`, true)}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Estimasi Per Siklus</span>
                    <span class="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums">${App.formatIDR(totalEst)}</span>
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Rincian Item (${items.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                    ${items.length ? items.map((it) => `
                        <div class="p-3 flex items-start justify-between gap-3 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <div class="font-semibold text-slate-800 dark:text-slate-200">${App.escapeHtml(it.deskripsi || '-')}</div>
                                <div class="text-[11px] text-slate-400 font-mono">${Number(it.kuantitas || 1)} ${App.escapeHtml(it.satuan || '')} &times; ${App.formatIDR(it.harga_satuan || 0)}</div>
                            </div>
                            <span class="font-mono font-bold text-slate-900 dark:text-white shrink-0">${App.formatIDR(Number(it.kuantitas || 1) * Number(it.harga_satuan || 0))}</span>
                        </div>
                    `).join('') : '<div class="p-3 text-slate-400 italic">Tidak ada item.</div>'}
                </div>
            </div>
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            ${typeof window.triggerGenerateInvoice === 'function' ? `<button type="button" onclick="App.closeDrawer(); window.triggerGenerateInvoice(${Number(rec.id)})" class="px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 flex items-center gap-1.5"><i class="ri-play-circle-line"></i><span>Generate Faktur</span></button>` : ''}
            ${typeof window.editRecurring === 'function' ? `<button type="button" onclick="App.closeDrawer(); window.editRecurring(${Number(rec.id)})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Template</span></button>` : ''}
        </div>
    `;
    App.openDrawer(`Tagihan Berulang #${Number(rec.id)}`, bodyHtml, footerHtml, App.renderStatusBadge(rec.status || 'aktif', 'recurring'));
}

export function showMaintenanceQuickDrawer(m) {
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(m.nama_aset || m.domain_name || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(m.nama_perusahaan || '-')} ${m.nama_project ? `· ${App.escapeHtml(m.nama_project)}` : ''}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    ${renderKvRow('Domain / URL', App.escapeHtml(m.domain_name || '-'), true)}
                    ${renderKvRow('Provider / IP', `${App.escapeHtml(m.provider || '-')}${m.ip_address ? ` (${App.escapeHtml(m.ip_address)})` : ''}`, true)}
                    ${renderKvRow('Berakhir Layanan', App.formatDate(m.tanggal_berakhir), true)}
                    ${renderKvRow('Kadaluarsa SSL', m.ssl_expiry ? App.formatDate(m.ssl_expiry) : '-', true)}
                    ${renderKvRow('Status Uptime', App.escapeHtml(String(m.last_health_status || 'belum dicek').toUpperCase()), true)}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Biaya Perpanjangan</span>
                    <span class="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums">${App.formatIDR(m.biaya_perpanjangan || 0)} <span class="text-[11px] font-sans font-normal text-slate-400">/ ${App.escapeHtml(m.siklus || 'tahun')}</span></span>
                </div>
            </div>
            ${m.catatan ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Catatan Teknis</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(m.catatan)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            ${typeof window.checkSlaHealth === 'function' ? `<button type="button" onclick="App.closeDrawer(); window.checkSlaHealth(${Number(m.id)})" class="px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 flex items-center gap-1.5"><i class="ri-pulse-line"></i><span>Uji Uptime</span></button>` : ''}
            ${typeof window.editSla === 'function' ? `<button type="button" onclick="App.closeDrawer(); window.editSla(${Number(m.id)})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit SLA / Domain</span></button>` : ''}
        </div>
    `;
    App.openDrawer(`SLA & Domain #${Number(m.id)}`, bodyHtml, footerHtml);
}

export function showCompanyAssetQuickDrawer(a) {
    const biayaLabel = (!a.mata_uang || a.mata_uang === 'IDR')
        ? App.formatIDR(a.biaya || 0)
        : `${App.escapeHtml(a.mata_uang)} ${Number(a.biaya || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(a.nama_aset || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(a.provider || '-')} · ${App.escapeHtml(a.kategori || '-')}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    ${renderKvRow('Siklus Tagih', App.escapeHtml(a.siklus || '-'))}
                    ${renderKvRow('Jatuh Tempo', a.tanggal_kadaluarsa ? App.formatDate(a.tanggal_kadaluarsa) : '-', true)}
                    ${renderKvRow('Auto-Renew', Number(a.auto_renew || 0) === 1 ? 'Aktif' : 'Manual')}
                    ${renderKvRow('Akun / Email Terdaftar', App.escapeHtml(a.akun_email || '-'), true)}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Biaya Langganan</span>
                    <span class="text-lg font-black font-mono text-slate-900 dark:text-white tabular-nums">${biayaLabel}</span>
                </div>
            </div>
            ${a.catatan ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Spesifikasi & Catatan</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(a.catatan)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            ${a.url_portal ? `<a href="${App.escapeHtml(a.url_portal)}" target="_blank" rel="noopener noreferrer" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-external-link-line text-indigo-500"></i><span>Portal Provider</span></a>` : ''}
            ${typeof window.editAsset === 'function' ? `<button type="button" onclick="App.closeDrawer(); window.editAsset(${Number(a.id)})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Aset</span></button>` : ''}
        </div>
    `;
    App.openDrawer(`Aset & Cloud #${Number(a.id)}`, bodyHtml, footerHtml);
}
