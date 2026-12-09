// assets/js/core/quick-preview.js — Unified Slide-Over Quick Preview Drawers (Invoice & Quotation)

function _renderItemsList(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return '<div class="p-3 text-slate-400 italic">Tidak ada item.</div>';
    }
    return items.map((it) => {
        const qty = Number(it.kuantitas ?? it.qty ?? 0);
        const unitPrice = Number(it.harga_satuan ?? 0);
        const lineTotal = Number(it.total_harga ?? it.subtotal ?? (qty * unitPrice));
        return `
            <div class="p-3 flex items-start justify-between gap-3 bg-white dark:bg-slate-900">
                <div class="min-w-0">
                    <div class="font-semibold text-slate-800 dark:text-slate-200">${App.escapeHtml(it.deskripsi || it.nama_item || it.nama_layanan || '-')}</div>
                    <div class="text-[11px] text-slate-400 font-mono">${qty} ${App.escapeHtml(it.satuan || '')} &times; ${App.formatIDR(unitPrice)}</div>
                </div>
                <span class="font-mono font-bold text-slate-900 dark:text-white shrink-0">${App.formatIDR(lineTotal)}</span>
            </div>
        `;
    }).join('');
}

function _renderActivityTrail(doc) {
    const rows = [];
    if (doc.last_sent_at) {
        rows.push(`<span class="inline-flex items-center gap-1"><i class="${doc.last_sent_via === 'email' ? 'ri-mail-check-line text-indigo-500' : 'ri-whatsapp-line text-emerald-500'}"></i>Dikirim via ${String(doc.last_sent_via || 'wa').toUpperCase()} · ${App.formatDate(doc.last_sent_at)}</span>`);
    }
    if (Number(doc.view_count || 0) > 0) {
        rows.push(`<span class="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400"><i class="ri-eye-line"></i>Dibuka ${Number(doc.view_count)}x${doc.last_viewed_at ? ` (${App.formatDateTime(doc.last_viewed_at)})` : ''}</span>`);
    }
    if (doc.approved_at || doc.approved_by) {
        rows.push(`<span class="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><i class="ri-checkbox-circle-line"></i>Disetujui ${App.escapeHtml(doc.approved_by || 'Klien')}${doc.approved_at ? ` · ${App.formatDateTime(doc.approved_at)}` : ''}</span>`);
    }
    if (rows.length === 0) return '';
    return `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">${rows.join('')}</div>`;
}

export function showInvoiceQuickDrawer(inv) {
    const items = Array.isArray(inv.items) ? inv.items : [];
    const pays = Array.isArray(inv.payments) ? inv.payments : [];
    const total = Number(inv.total_tagihan || 0);
    const sisa = Math.max(0, Number(inv.sisa_tagihan || 0));
    const paid = Math.max(0, total - sisa);
    const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
    const token = inv.public_token || inv.nomor_invoice || '';

    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="font-bold text-slate-900 dark:text-white">${App.escapeHtml(inv.nama_perusahaan || inv.client_nama || '-')}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(inv.penanggung_jawab || '-')}${inv.client_telepon ? ` · ${App.escapeHtml(inv.client_telepon)}` : ''}</div>
                        ${inv.nama_project ? `<div class="text-[11px] text-primary-600 dark:text-primary-400 mt-0.5"><i class="ri-git-branch-line"></i> ${App.escapeHtml(inv.nama_project)}</div>` : ''}
                    </div>
                    ${token ? `<button type="button" onclick="window.copyPublicPortalLink('${App.escapeHtml(token)}')" class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 shrink-0" title="Salin tautan Portal Faktur"><i class="ri-link mr-1"></i>Salin Link</button>` : ''}
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-[11px]">
                    <div><span class="text-slate-400 block">Terbit</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${App.formatDate(inv.tanggal_invoice)}</span></div>
                    <div class="text-right"><span class="text-slate-400 block">Jatuh Tempo</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${App.formatDate(inv.tanggal_jatuh_tempo)}</span></div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1.5">
                    <div class="flex justify-between text-[11px]"><span class="text-slate-500">Progres Pelunasan</span><span class="font-mono font-bold text-slate-700 dark:text-slate-300">${pct}% (${App.formatIDR(paid)})</span></div>
                    <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width:${pct}%"></div></div>
                    <div class="flex justify-between text-[11px] pt-1"><span class="text-slate-500">Subtotal</span><span class="font-mono">${App.formatIDR(inv.subtotal ?? total)}</span></div>
                    ${Number(inv.diskon_nominal || 0) > 0 ? `<div class="flex justify-between text-[11px]"><span class="text-slate-500">Diskon</span><span class="font-mono text-rose-500">-${App.formatIDR(inv.diskon_nominal)}</span></div>` : ''}
                    ${Number(inv.pajak_nominal || 0) > 0 ? `<div class="flex justify-between text-[11px]"><span class="text-slate-500">Pajak (${Number(inv.pajak_persen || 0)}%)</span><span class="font-mono">${App.formatIDR(inv.pajak_nominal)}</span></div>` : ''}
                    <div class="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200/60 dark:border-slate-700"><span>Total Tagihan</span><span class="font-mono">${App.formatIDR(total)}</span></div>
                    <div class="flex justify-between font-black ${sisa > 0 ? 'text-rose-600' : 'text-emerald-600'}"><span>Sisa Tagihan</span><span class="font-mono">${App.formatIDR(sisa)}</span></div>
                </div>
            </div>
            ${_renderActivityTrail(inv)}
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Rincian Item (${items.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">${_renderItemsList(items)}</div>
            </div>
            ${pays.length ? `
                <div>
                    <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Riwayat Pembayaran (${pays.length})</div>
                    <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                        ${pays.map(p => `<div class="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900"><div><div class="font-mono font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(p.nomor_pembayaran)}</div><div class="text-[11px] text-slate-400">${App.formatDate(p.tanggal_bayar)}</div></div><span class="font-mono font-bold text-emerald-600">${App.formatIDR(p.jumlah_bayar)}</span></div>`).join('')}
                    </div>
                </div>
            ` : ''}
            ${inv.catatan_klien ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Catatan Klien</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(inv.catatan_klien)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            <button type="button" onclick="window.printInvoicePdf(${inv.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-file-pdf-2-line text-rose-500"></i><span>PDF</span></button>
            <button type="button" onclick="window.sendInvoiceEmail(${inv.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-mail-send-line text-indigo-500"></i><span>Email</span></button>
            <button type="button" onclick="window.sendInvoiceWA(${inv.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-whatsapp-line text-emerald-500"></i><span>WhatsApp</span></button>
            ${sisa > 0 ? `<button type="button" onclick="App.closeDrawer(); window.recordPaymentDirect(${inv.id}, '${App.escapeHtml(inv.nomor_invoice)}', ${sisa})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-wallet-3-line"></i><span>Catat Bayar</span></button>` : ''}
        </div>
    `;
    App.openDrawer(`Faktur ${App.escapeHtml(inv.nomor_invoice)}`, bodyHtml, footerHtml, App.renderStatusBadge(inv.status, 'invoice'));
}

export function showQuotationQuickDrawer(q) {
    const items = Array.isArray(q.items) ? q.items : [];
    const token = q.public_token || '';
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                        <div class="font-bold text-slate-900 dark:text-white">${App.escapeHtml(q.judul_penawaran || '-')}</div>
                        <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">${App.escapeHtml(q.nama_perusahaan || q.client_nama || q.nama_klien_prospek || '-')}</div>
                        <div class="text-[11px] text-slate-400">${App.escapeHtml(q.penanggung_jawab || '-')}${q.client_telepon ? ` · ${App.escapeHtml(q.client_telepon)}` : ''}</div>
                    </div>
                    ${token ? `<button type="button" onclick="window.copyPublicQuotationLink('${App.escapeHtml(token)}')" class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 shrink-0" title="Salin tautan Penawaran"><i class="ri-link mr-1"></i>Salin Link</button>` : ''}
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-[11px]">
                    <div><span class="text-slate-400 block">Tanggal</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${App.formatDate(q.tanggal_penawaran)}</span></div>
                    <div class="text-right"><span class="text-slate-400 block">Berlaku Sampai</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${q.berlaku_sampai ? App.formatDate(q.berlaku_sampai) : '-'}</span></div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1">
                    <div class="flex justify-between text-[11px]"><span class="text-slate-500">Subtotal</span><span class="font-mono">${App.formatIDR(q.subtotal ?? q.total_akhir)}</span></div>
                    ${Number(q.diskon_nominal || 0) > 0 ? `<div class="flex justify-between text-[11px]"><span class="text-slate-500">Diskon</span><span class="font-mono text-rose-500">-${App.formatIDR(q.diskon_nominal)}</span></div>` : ''}
                    ${Number(q.pajak_nominal || 0) > 0 ? `<div class="flex justify-between text-[11px]"><span class="text-slate-500">Pajak (${Number(q.pajak_persen || 0)}%)</span><span class="font-mono">${App.formatIDR(q.pajak_nominal)}</span></div>` : ''}
                    <div class="flex justify-between font-black text-slate-900 dark:text-white pt-1 border-t border-slate-200/60 dark:border-slate-700"><span>Total Penawaran</span><span class="font-mono">${App.formatIDR(q.total_akhir)}</span></div>
                </div>
            </div>
            ${_renderActivityTrail(q)}
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Rincian Item (${items.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">${_renderItemsList(items)}</div>
            </div>
            ${q.ruang_lingkup ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Ruang Lingkup</div><div class="text-slate-600 dark:text-slate-300 line-clamp-5 whitespace-pre-line">${App.escapeHtml(q.ruang_lingkup)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            <button type="button" onclick="window.printQuotationPdf(${q.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-file-pdf-2-line text-rose-500"></i><span>PDF</span></button>
            <button type="button" onclick="window.sendQuotationEmail(${q.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-mail-send-line text-indigo-500"></i><span>Email</span></button>
            <button type="button" onclick="window.sendQuotationWA(${q.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-whatsapp-line text-emerald-500"></i><span>WhatsApp</span></button>
            ${q.status === 'disetujui' ? `<button type="button" onclick="App.closeDrawer(); window.convertQuotationToInvoice(${q.id}, '${App.escapeHtml(q.nomor_penawaran)}')" class="ml-auto px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-exchange-dollar-line"></i><span>Buat Faktur</span></button>` : (q.status !== 'dikonversi' ? `<button type="button" onclick="App.closeDrawer(); window.editQuotation(${q.id})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Ubah</span></button>` : '')}
        </div>
    `;
    App.openDrawer(`Penawaran ${App.escapeHtml(q.nomor_penawaran)}`, bodyHtml, footerHtml, App.renderStatusBadge(q.status, 'quotation'));
}

export function showPaymentQuickDrawer(p) {
    const channel = `${p.nama_bank || p.nama_metode || '-'}${p.nomor_rekening ? ` (${p.nomor_rekening})` : ''}`;
    const terbilangText = typeof App.terbilang === 'function' ? `${App.terbilang(p.jumlah_bayar)} Rupiah` : '';
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="font-bold text-slate-900 dark:text-white">${App.escapeHtml(p.client_nama || '-')}</div>
                        ${p.client_pic ? `<div class="text-[11px] text-slate-500 mt-0.5">PIC: ${App.escapeHtml(p.client_pic)}</div>` : ''}
                    </div>
                    <a href="#/invoices?q=${encodeURIComponent(p.nomor_invoice || '')}" onclick="App.closeDrawer()" class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] font-bold text-primary-600 dark:text-primary-400 hover:bg-slate-100 shrink-0">${App.escapeHtml(p.nomor_invoice || '-')}</a>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-[11px]">
                    <div><span class="text-slate-400 block">Tanggal Bayar</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${App.formatDate(p.tanggal_bayar)}</span></div>
                    <div class="text-right"><span class="text-slate-400 block">Verifikator</span><span class="font-semibold text-slate-700 dark:text-slate-300">${App.escapeHtml(p.verifikator_nama || 'Bagian Keuangan')}</span></div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Kanal / Rekening</span><span class="font-semibold text-slate-800 dark:text-slate-200 text-right">${App.escapeHtml(channel)}</span></div>
                    ${p.atas_nama ? `<div class="flex justify-between gap-2"><span class="text-slate-500">Atas Nama</span><span class="text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(p.atas_nama)}</span></div>` : ''}
                    <div class="flex justify-between gap-2"><span class="text-slate-500">No. Referensi</span><span class="font-mono text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(p.nomor_referensi || '-')}</span></div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Jumlah Diterima</span>
                    <span class="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">${App.formatIDR(p.jumlah_bayar)}</span>
                </div>
                ${terbilangText ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 italic">${App.escapeHtml(terbilangText)}</div>` : ''}
            </div>
            ${p.catatan ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Catatan Transaksi</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(p.catatan)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            <button type="button" onclick="window.printPaymentReceiptPdf(${p.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-file-pdf-2-line text-rose-500"></i><span>PDF Kuitansi</span></button>
            <button type="button" onclick="window.sendPaymentEmail(${p.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-mail-send-line text-indigo-500"></i><span>Email</span></button>
            <button type="button" onclick="App.closeDrawer(); window.viewReceipt(${p.id})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-file-list-3-line"></i><span>Kuitansi Resmi</span></button>
        </div>
    `;
    App.openDrawer(`Kuitansi ${App.escapeHtml(p.nomor_pembayaran)}`, bodyHtml, footerHtml, App.renderStatusBadge('lunas', 'invoice'));
}

export function showProjectQuickDrawer(p) {
    const invoices = Array.isArray(p.invoices) ? p.invoices : [];
    const payments = Array.isArray(p.payments) ? p.payments : [];
    const totalPiutang = Number(p.total_piutang || 0);
    const totalTerbayar = Number(p.total_terbayar || 0);
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(p.nama_project || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(p.client_nama || '-')}</div>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-[11px]">
                    <div><span class="text-slate-400 block">Mulai</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${p.tanggal_mulai ? App.formatDate(p.tanggal_mulai) : '-'}</span></div>
                    <div class="text-right"><span class="text-slate-400 block">Target Selesai</span><span class="font-mono font-semibold text-slate-700 dark:text-slate-300">${p.tanggal_deadline ? App.formatDate(p.tanggal_deadline) : '-'}</span></div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Nilai Proyek</span><span class="font-mono font-bold text-slate-900 dark:text-white">${App.formatIDR(p.nilai_project ?? p.nilai_kontrak ?? 0)}</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Sudah Terbayar</span><span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">${App.formatIDR(totalTerbayar)}</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Piutang Proyek</span><span class="font-mono font-black ${totalPiutang > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}">${App.formatIDR(totalPiutang)}</span></div>
                    <div class="flex justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700"><span class="text-slate-500">Progres</span><span class="font-mono font-bold text-primary-600">${Number(p.progress_persen || 0)}%</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Git / Branch</span><span class="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[200px]">${App.escapeHtml(p.git_branch || 'main')} · ${App.escapeHtml(p.deploy_status || 'idle')}</span></div>
                    ${p.app_url ? `<div class="flex justify-between gap-2"><span class="text-slate-500">URL Aplikasi</span><a href="${App.escapeHtml(p.app_url)}" target="_blank" rel="noopener noreferrer" class="text-primary-600 hover:underline truncate max-w-[210px]">${App.escapeHtml(p.app_url)}</a></div>` : ''}
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Tagihan &amp; Piutang (${invoices.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                    ${invoices.length ? invoices.map(inv => `
                        <div class="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <a href="#/invoices?q=${encodeURIComponent(inv.nomor_invoice)}" onclick="App.closeDrawer()" class="font-mono font-bold text-primary-600 hover:underline">${App.escapeHtml(inv.nomor_invoice)}</a>
                                <div class="text-[11px] text-slate-400">${App.formatDate(inv.tanggal_invoice)} · ${App.renderStatusBadge(inv.status, 'invoice')}</div>
                            </div>
                            <div class="text-right shrink-0">
                                <div class="font-mono font-bold text-slate-900 dark:text-white">${App.formatIDR(inv.total_tagihan)}</div>
                                ${Number(inv.sisa_tagihan || 0) > 0 ? `<div class="text-[10px] font-mono text-rose-600">Sisa: ${App.formatIDR(inv.sisa_tagihan)}</div>` : ''}
                            </div>
                        </div>
                    `).join('') : '<div class="p-3 text-slate-400 italic">Belum ada faktur untuk proyek ini.</div>'}
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Riwayat Pembayaran (${payments.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                    ${payments.length ? payments.map(py => `
                        <div class="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <div class="font-mono font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(py.nomor_pembayaran)}</div>
                                <div class="text-[11px] text-slate-400">${App.formatDate(py.tanggal_bayar)} · ${App.escapeHtml(py.nomor_invoice || '')}${py.nama_metode ? ` · ${App.escapeHtml(py.nama_metode)}` : ''}</div>
                            </div>
                            <span class="font-mono font-bold text-emerald-600 shrink-0">${App.formatIDR(py.jumlah_bayar)}</span>
                        </div>
                    `).join('') : '<div class="p-3 text-slate-400 italic">Belum ada pembayaran tercatat.</div>'}
                </div>
            </div>
            ${p.deskripsi ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Deskripsi Proyek</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(p.deskripsi)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            <button type="button" onclick="App.closeDrawer(); window.openProjectKanban(${p.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-kanban-view text-primary-500"></i><span>Kanban</span></button>
            <button type="button" onclick="App.closeDrawer(); window.manageProjectMilestones(${p.id})" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-calendar-todo-line text-amber-500"></i><span>Termin</span></button>
            <button type="button" onclick="App.closeDrawer(); window.editProject(${p.id})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Proyek</span></button>
        </div>
    `;
    App.openDrawer(`Proyek ${App.escapeHtml(p.kode_project || '')}`, bodyHtml, footerHtml, App.renderStatusBadge(p.status, 'project'));
}

export function showClientQuickDrawer(c) {
    const projects = Array.isArray(c.projects) ? c.projects : [];
    const services = Array.isArray(c.services) ? c.services : [];
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(c.nama_perusahaan || '-')}</div>
                    <div class="text-[11px] font-mono text-primary-600 dark:text-primary-400 mt-0.5">${App.escapeHtml(c.kode_klien || '-')}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1.5 text-[11px]">
                    <div class="flex justify-between gap-2"><span class="text-slate-500">PIC</span><span class="font-semibold text-slate-800 dark:text-slate-200 text-right">${App.escapeHtml(c.penanggung_jawab || '-')}</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Email</span><span class="font-mono text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(c.email || '-')}</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Telepon / WA</span><span class="font-mono text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(c.telepon || '-')}</span></div>
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Kota</span><span class="text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(c.kota || '-')}</span></div>
                    ${c.npwp ? `<div class="flex justify-between gap-2"><span class="text-slate-500">NPWP</span><span class="font-mono text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(c.npwp)}</span></div>` : ''}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex justify-between gap-2">
                    <span class="text-slate-500">Piutang Berjalan</span>
                    <span class="font-mono font-bold ${Number(c.total_piutang || 0) > 0 ? 'text-amber-600' : 'text-slate-700 dark:text-slate-300'}">${App.formatIDR(c.total_piutang || 0)}</span>
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Daftar Proyek (${projects.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                    ${projects.length ? projects.map(pr => `
                        <div class="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <a href="#/projects?q=${encodeURIComponent(pr.kode_project || '')}" onclick="App.closeDrawer()" class="font-semibold text-slate-800 dark:text-slate-200 hover:text-primary-600 truncate block">${App.escapeHtml(pr.nama_project || '-')}</a>
                                <div class="text-[11px] font-mono text-slate-400">${App.escapeHtml(pr.kode_project || '-')} · ${App.renderStatusBadge(pr.status, 'project')}</div>
                            </div>
                            <span class="font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0">${App.formatIDR(pr.nilai_kontrak || 0)}</span>
                        </div>
                    `).join('') : '<div class="p-3 text-slate-400 italic">Belum ada proyek terdaftar.</div>'}
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Layanan yang Dipakai (${services.length})</div>
                <div class="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                    ${services.length ? services.map(sv => `
                        <div class="p-3 flex items-start justify-between gap-2 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <div class="font-semibold text-slate-800 dark:text-slate-200">${App.escapeHtml(sv.deskripsi || '-')}</div>
                                ${sv.source ? `<div class="text-[11px] text-slate-400 mt-0.5">${App.escapeHtml(sv.source)}</div>` : ''}
                            </div>
                            <span class="font-mono font-bold text-slate-900 dark:text-white shrink-0">${App.formatIDR(sv.harga_satuan || 0)}</span>
                        </div>
                    `).join('') : '<div class="p-3 text-slate-400 italic">Belum ada layanan aktif / SLA tercatat.</div>'}
                </div>
            </div>
            ${c.alamat ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Alamat</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(c.alamat)}</div></div>` : ''}
            ${c.catatan ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Catatan</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(c.catatan)}</div></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            ${c.telepon ? `<button type="button" onclick="App.openWhatsApp('${App.escapeHtml(c.telepon)}')" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-whatsapp-line text-emerald-500"></i><span>WhatsApp</span></button>` : ''}
            ${c.portal_token ? `<button type="button" onclick="App.closeDrawer(); window.openClientPortal('${App.escapeHtml(c.portal_token)}')" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5"><i class="ri-external-link-line text-indigo-500"></i><span>Portal</span></button>` : ''}
            <button type="button" onclick="App.closeDrawer(); window.editClient(${c.id})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Klien</span></button>
        </div>
    `;
    App.openDrawer(`Profil ${App.escapeHtml(c.nama_perusahaan || 'Pelanggan')}`, bodyHtml, footerHtml, App.renderStatusBadge(c.status, 'client'));
}

export function showExpenseQuickDrawer(exp) {
    const bodyHtml = `
        <div class="space-y-4 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div>
                    <div class="font-bold text-slate-900 dark:text-white text-sm">${App.escapeHtml(exp.judul || '-')}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(exp.nama_kategori || '-')} · ${App.formatDate(exp.tanggal)}</div>
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-[11px]">
                    <div class="flex justify-between gap-2"><span class="text-slate-500">Vendor / Penerima</span><span class="font-semibold text-slate-800 dark:text-slate-200 text-right">${App.escapeHtml(exp.penerima || '-')}</span></div>
                    ${exp.nama_project ? `<div class="flex justify-between gap-2"><span class="text-slate-500">Alokasi Proyek</span><span class="text-primary-600 font-semibold text-right">${App.escapeHtml(exp.nama_project)}</span></div>` : ''}
                    ${exp.nama_bank || exp.nama_metode ? `<div class="flex justify-between gap-2"><span class="text-slate-500">Sumber Kas/Bank</span><span class="text-slate-700 dark:text-slate-300 text-right">${App.escapeHtml(exp.nama_bank || exp.nama_metode)}</span></div>` : ''}
                    ${Number(exp.ppn_masukan || 0) > 0 ? `<div class="flex justify-between gap-2"><span class="text-slate-500">PPN Masukan</span><span class="font-mono">${App.formatIDR(exp.ppn_masukan)}</span></div>` : ''}
                    ${Number(exp.pph23_terpotong || 0) > 0 ? `<div class="flex justify-between gap-2"><span class="text-slate-500">PPh 23 Terpotong</span><span class="font-mono">${App.formatIDR(exp.pph23_terpotong)}</span></div>` : ''}
                </div>
                <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Nominal Pengeluaran</span>
                    <span class="text-lg font-black font-mono text-rose-600 dark:text-rose-400">${App.formatIDR(exp.jumlah || 0)}</span>
                </div>
            </div>
            ${exp.deskripsi ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"><div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Keterangan</div><div class="text-slate-600 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(exp.deskripsi)}</div></div>` : ''}
            ${exp.bukti_file ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between"><span class="text-slate-500 font-semibold">Lampiran Bukti</span><a href="${App.escapeHtml(exp.bukti_file)}" target="_blank" rel="noopener noreferrer" class="text-primary-600 hover:underline font-bold inline-flex items-center gap-1"><i class="ri-attachment-2"></i><span>Lihat File</span></a></div>` : ''}
        </div>
    `;
    const footerHtml = `
        <div class="flex flex-wrap items-center gap-2 w-full">
            <button type="button" onclick="App.closeDrawer(); window.editExpense(${exp.id})" class="ml-auto px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5"><i class="ri-edit-line"></i><span>Edit Pengeluaran</span></button>
        </div>
    `;
    App.openDrawer(`Pengeluaran ${App.escapeHtml(exp.nomor_pengeluaran || '')}`, bodyHtml, footerHtml);
}
