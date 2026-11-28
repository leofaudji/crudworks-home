// assets/js/core/split-view.js — Helper Split-View (Panel Kiri-Kanan) untuk Tiket & Penawaran
import { App } from '../app.js';

export function initSplitViewController({
    toggleBtnId,
    layoutId,
    listWrapId,
    detailPanelId,
    storageKey,
    emptyTitle = 'Pilih item di sebelah kiri',
    emptySubtitle = 'Klik salah satu baris pada daftar untuk melihat detail dan menindaklanjuti langsung di panel ini.'
}) {
    let enabled = false;
    try { enabled = localStorage.getItem(storageKey) === '1'; } catch (_) {}

    const apply = () => {
        const btn = document.getElementById(toggleBtnId);
        const layout = document.getElementById(layoutId);
        const listWrap = document.getElementById(listWrapId);
        const panel = document.getElementById(detailPanelId);
        if (!layout || !listWrap || !panel) return;

        if (btn) {
            btn.className = enabled
                ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-primary-600 text-white shadow-xs inline-flex items-center gap-1.5 transition shrink-0'
                : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition shrink-0';
        }

        layout.classList.toggle('lg:grid-cols-12', enabled);
        listWrap.classList.toggle('lg:col-span-5', enabled);
        panel.classList.toggle('hidden', !enabled);
        panel.classList.toggle('lg:col-span-7', enabled);

        if (enabled && !panel.dataset.hasContent) {
            panel.innerHTML = `
                <div class="p-10 text-center space-y-2">
                    <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto text-2xl">
                        <i class="ri-layout-column-line"></i>
                    </div>
                    <div class="text-sm font-bold text-slate-700 dark:text-slate-200">${App.escapeHtml(emptyTitle)}</div>
                    <div class="text-xs text-slate-400 max-w-sm mx-auto">${App.escapeHtml(emptySubtitle)}</div>
                </div>
            `;
        }
    };

    const toggle = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        enabled = !enabled;
        try { localStorage.setItem(storageKey, enabled ? '1' : '0'); } catch (_) {}
        apply();
    };

    document.getElementById(toggleBtnId)?.addEventListener('click', toggle);
    apply();

    return {
        isEnabled: () => enabled,
        apply
    };
}

export async function renderTicketSplitDetail(panelId, ticketId, onReloadList) {
    const panel = document.getElementById(panelId);
    if (!panel || !ticketId) return;
    panel.dataset.hasContent = '1';
    panel.innerHTML = `<div class="p-10 text-center text-xs text-slate-400"><i class="ri-loader-4-line text-xl animate-spin inline-block mb-1"></i><div>Memuat detail tiket...</div></div>`;

    const res = await App.api(`tickets/${ticketId}`, { cache: false });
    if (!res || !res.success || !res.data) {
        panel.innerHTML = `<div class="p-8 text-center text-xs text-rose-500">Gagal memuat detail tiket.</div>`;
        return;
    }

    const t = res.data;
    const logs = t.logs || [];
    panel.innerHTML = `
        <div class="p-5 sm:p-6 space-y-4 text-xs">
            <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-mono font-bold text-primary-600">${App.escapeHtml(t.nomor_tiket)}</span>
                        ${App.renderStatusBadge(t.status, 'ticket')}
                        ${App.renderStatusBadge(t.prioritas, 'priority')}
                    </div>
                    <h3 class="text-base font-bold text-slate-900 dark:text-white mt-1">${App.escapeHtml(t.judul)}</h3>
                    <div class="text-[11px] text-slate-400 mt-0.5">${App.escapeHtml(t.nama_perusahaan || '-')}${t.nama_project ? ` · ${App.escapeHtml(t.nama_project)}` : ''}</div>
                </div>
                <button type="button" onclick="window.openAdminTicketModal(${t.id})" class="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-bold shrink-0 hover:opacity-90 transition">
                    <i class="ri-fullscreen-line mr-1"></i>Buka Penuh
                </button>
            </div>

            ${t.deskripsi ? `
                <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed max-h-40 overflow-y-auto">
                    ${App.escapeHtml(t.deskripsi)}
                </div>
            ` : ''}

            <div class="space-y-2">
                <div class="text-[11px] font-bold uppercase text-slate-400">Riwayat &amp; Balasan Support (${logs.length})</div>
                <div class="space-y-2 max-h-56 overflow-y-auto pr-1">
                    ${logs.length ? logs.map((l) => `
                        <div class="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                            <div class="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                                <span class="font-bold text-slate-700 dark:text-slate-200">${App.escapeHtml(l.actor_name || 'Sistem')}</span>
                                <span class="font-mono">${App.escapeHtml(l.created_at || '')}</span>
                            </div>
                            <div class="text-slate-700 dark:text-slate-300 whitespace-pre-line">${App.escapeHtml(l.ringkasan || '')}</div>
                        </div>
                    `).join('') : '<div class="py-4 text-center text-slate-400">Belum ada log balasan.</div>'}
                </div>
            </div>

            <form id="split-ticket-reply-form" class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <textarea id="split-ticket-reply-text" rows="2" required placeholder="Tulis catatan teknis / balasan cepat..."
                    class="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500"></textarea>
                <div class="flex justify-end">
                    <button type="submit" class="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition">
                        <i class="ri-send-plane-line"></i><span>Kirim Balasan</span>
                    </button>
                </div>
            </form>
        </div>
    `;

    document.getElementById('split-ticket-reply-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const txt = document.getElementById('split-ticket-reply-text')?.value.trim();
        if (!txt) return;
        const r = await App.api(`tickets/${t.id}/logs`, {
            method: 'POST',
            body: { tipe_aktivitas: 'balasan', ringkasan: txt, durasi_menit: 0, is_billable: 0 }
        });
        if (r?.success) {
            App.toast('Balasan tiket ditambahkan', 'success');
            await renderTicketSplitDetail(panelId, t.id, onReloadList);
            if (typeof onReloadList === 'function') onReloadList();
        }
    });
}

export async function renderQuotationSplitDetail(panelId, quoId) {
    const panel = document.getElementById(panelId);
    if (!panel || !quoId) return;
    panel.dataset.hasContent = '1';
    panel.innerHTML = `<div class="p-10 text-center text-xs text-slate-400"><i class="ri-loader-4-line text-xl animate-spin inline-block mb-1"></i><div>Memuat detail penawaran...</div></div>`;

    const res = await App.api(`quotations/${quoId}`, { cache: false });
    if (!res || !res.success || !res.data) {
        panel.innerHTML = `<div class="p-8 text-center text-xs text-rose-500">Gagal memuat detail penawaran.</div>`;
        return;
    }

    const q = res.data;
    const items = q.items || [];
    panel.innerHTML = `
        <div class="p-5 sm:p-6 space-y-4 text-xs">
            <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-mono font-bold text-primary-600">${App.escapeHtml(q.nomor_penawaran)}</span>
                        ${App.renderStatusBadge(q.status, 'quotation')}
                    </div>
                    <h3 class="text-base font-bold text-slate-900 dark:text-white mt-1">${App.escapeHtml(q.nama_perusahaan || '-')}</h3>
                    <div class="text-[11px] text-slate-400 font-mono mt-0.5">Terbit: ${App.formatDate(q.tanggal_penawaran)} · Berlaku s/d ${App.formatDate(q.berlaku_hingga)}</div>
                </div>
                <div class="text-right">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Total Penawaran</div>
                    <div class="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">${App.formatIDR(q.total_penawaran || 0)}</div>
                </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" onclick="window.editQuotation(${q.id})" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 font-bold text-[11px]"><i class="ri-edit-line mr-1"></i>Edit</button>
                <button type="button" onclick="window.printQuotationPdf(${q.id}, 'bloburl')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px]"><i class="ri-file-pdf-2-line mr-1 text-rose-500"></i>Pratinjau PDF</button>
                <button type="button" onclick="window.sendQuotationEmail(${q.id})" class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold text-[11px]"><i class="ri-mail-send-line mr-1"></i>Email</button>
                <button type="button" onclick="window.sendQuotationWA(${q.id})" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]"><i class="ri-whatsapp-line mr-1"></i>WhatsApp</button>
            </div>

            <div class="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <table class="w-full text-xs text-left">
                    <thead class="bg-slate-50 dark:bg-slate-800/60 text-[10px] uppercase font-bold text-slate-500">
                        <tr>
                            <th class="py-2 px-3">Item / Layanan</th>
                            <th class="py-2 px-3 text-right">Qty</th>
                            <th class="py-2 px-3 text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        ${items.length ? items.map((it) => {
                            const qty = Number(it.kuantitas ?? it.qty ?? 1);
                            const lineTotal = Number(it.total_harga ?? it.subtotal ?? (qty * Number(it.harga_satuan || 0)));
                            return `
                            <tr>
                                <td class="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">${App.escapeHtml(it.deskripsi)}</td>
                                <td class="py-2 px-3 text-right font-mono">${qty} ${App.escapeHtml(it.satuan || '')}</td>
                                <td class="py-2 px-3 text-right font-mono font-bold">${App.formatIDR(lineTotal)}</td>
                            </tr>
                        `;
                        }).join('') : '<tr><td colspan="3" class="py-4 text-center text-slate-400">Belum ada item.</td></tr>'}
                    </tbody>
                </table>
            </div>

            ${q.ruang_lingkup_fitur ? `
                <div>
                    <div class="text-[11px] font-bold uppercase text-slate-400 mb-1">Ringkasan Ruang Lingkup</div>
                    <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 whitespace-pre-line max-h-48 overflow-y-auto text-slate-600 dark:text-slate-300 leading-relaxed">${App.escapeHtml(q.ruang_lingkup_fitur)}</div>
                </div>
            ` : ''}
        </div>
    `;
}
