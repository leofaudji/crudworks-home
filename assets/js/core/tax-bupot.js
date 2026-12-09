// assets/js/core/tax-bupot.js — Pelacakan Bukti Potong PPh 23 per Faktur

const BUPOT_BADGES = {
    tidak_ada: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    menunggu: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    diterima: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
};

const BUPOT_LABELS = {
    tidak_ada: 'Non-Potong',
    menunggu: 'Menunggu Bupot',
    diterima: 'Bupot Diterima'
};

export async function renderTaxBupotSection(mountEl, tahun) {
    if (!mountEl) return;
    mountEl.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">Memuat daftar bukti potong PPh 23...</div>`;

    const res = await App.api(`reports/tax-bupot-list?tahun=${encodeURIComponent(tahun)}`, { cache: false });
    const rows = res?.success ? (res.data?.rows || []) : [];

    const waitingCount = rows.filter((r) => r.pph23_bupot_status === 'menunggu').length;
    const receivedCount = rows.filter((r) => r.pph23_bupot_status === 'diterima').length;
    const receivedTotal = rows.filter((r) => r.pph23_bupot_status === 'diterima').reduce((s, r) => s + Number(r.pph23_nominal || 0), 0);

    mountEl.innerHTML = `
        <div class="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                    <h4 class="text-sm font-bold text-slate-800 dark:text-white">Status Bukti Potong PPh 23 per Faktur (${App.escapeHtml(String(tahun))})</h4>
                    <p class="text-xs text-slate-500">Pantau faktur yang dipotong PPh 23 oleh klien dan nomor bukti potongnya.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold">Menunggu: ${waitingCount}</span>
                    <span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">Diterima: ${receivedCount} (${App.formatIDR(receivedTotal)})</span>
                </div>
            </div>
            <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table class="w-full text-left text-xs">
                    <thead class="bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th class="py-2.5 px-4">Faktur &amp; Klien</th>
                            <th class="py-2.5 px-4 text-right">DPP</th>
                            <th class="py-2.5 px-4 text-right">PPh 23 (2%)</th>
                            <th class="py-2.5 px-4">Status Bupot</th>
                            <th class="py-2.5 px-4">Nomor &amp; Tgl Bupot</th>
                            <th class="py-2.5 px-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                        ${rows.length ? rows.map((r) => {
                            const st = r.pph23_bupot_status || 'tidak_ada';
                            const est = Math.round(Number(r.dpp || 0) * 0.02);
                            const nom = Number(r.pph23_nominal || 0) > 0 ? Number(r.pph23_nominal) : est;
                            return `
                                <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                    <td class="py-2.5 px-4">
                                        <div class="font-mono font-bold text-slate-800 dark:text-slate-200">${App.escapeHtml(r.nomor_invoice)}</div>
                                        <div class="text-[11px] text-slate-500 truncate max-w-[200px]" title="${App.escapeHtml(r.nama_perusahaan)}">${App.escapeHtml(r.nama_perusahaan)}</div>
                                    </td>
                                    <td class="py-2.5 px-4 text-right font-mono tabular-nums">${App.formatIDR(r.dpp || 0)}</td>
                                    <td class="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">${App.formatIDR(nom)}</td>
                                    <td class="py-2.5 px-4 whitespace-nowrap">
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${BUPOT_BADGES[st] || BUPOT_BADGES.tidak_ada}">${BUPOT_LABELS[st] || st}</span>
                                    </td>
                                    <td class="py-2.5 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                        ${r.pph23_bupot_nomor ? App.escapeHtml(r.pph23_bupot_nomor) : '-'}
                                        ${r.pph23_bupot_tanggal ? `<div class="text-[10px] text-slate-400">${App.formatDate(r.pph23_bupot_tanggal)}</div>` : ''}
                                    </td>
                                    <td class="py-2.5 px-4 text-right whitespace-nowrap">
                                        <button type="button" data-bupot-id="${r.id}" class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold">Catat Bupot</button>
                                    </td>
                                </tr>
                            `;
                        }).join('') : `<tr><td colspan="6" class="py-8 text-center text-slate-400">Belum ada faktur terbit pada tahun ${App.escapeHtml(String(tahun))}.</td></tr>`}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    mountEl.querySelectorAll('[data-bupot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = rows.find((x) => Number(x.id) === Number(btn.dataset.bupotId));
            if (!row) return;
            const est = Math.round(Number(row.dpp || 0) * 0.02);
            App.openModal(`
                <form id="form-tax-bupot" class="p-6 space-y-4 text-xs">
                    <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                            <h3 class="text-base font-bold text-slate-900 dark:text-white">Bukti Potong PPh 23 — ${App.escapeHtml(row.nomor_invoice)}</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">${App.escapeHtml(row.nama_perusahaan)}</p>
                        </div>
                        <button type="button" onclick="App.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500"><i class="ri-close-line text-lg"></i></button>
                    </div>
                    <div>
                        <label class="block font-bold text-slate-600 dark:text-slate-300 mb-1">Status Bukti Potong</label>
                        <select id="bp-modal-status" class="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                            <option value="tidak_ada" ${row.pph23_bupot_status === 'tidak_ada' ? 'selected' : ''}>Tidak Dipotong / Non-Potong</option>
                            <option value="menunggu" ${row.pph23_bupot_status === 'menunggu' ? 'selected' : ''}>Menunggu Bupot dari Klien</option>
                            <option value="diterima" ${row.pph23_bupot_status === 'diterima' ? 'selected' : ''}>Bupot Sudah Diterima</option>
                        </select>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nominal PPh 23 (IDR)</label>
                            <input id="bp-modal-nom" type="number" min="0" step="100" value="${Number(row.pph23_nominal || 0) > 0 ? Number(row.pph23_nominal) : est}" class="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-600 dark:text-slate-300 mb-1">Tanggal Bupot</label>
                            <input id="bp-modal-tgl" type="date" value="${App.escapeHtml(row.pph23_bupot_tanggal || '')}" class="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs">
                        </div>
                    </div>
                    <div>
                        <label class="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nomor Bukti Potong</label>
                        <input id="bp-modal-no" type="text" value="${App.escapeHtml(row.pph23_bupot_nomor || '')}" placeholder="Mis. BP-23/2026/0012" class="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs">
                    </div>
                    <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                        <button type="button" onclick="App.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">Batal</button>
                        <button type="submit" id="btn-save-bupot" class="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold">Simpan Status</button>
                    </div>
                </form>
            `, 'max-w-md');

            document.getElementById('form-tax-bupot')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const saveBtn = document.getElementById('btn-save-bupot');
                App.btnLoading(saveBtn, true, 'Menyimpan...');
                const saveRes = await App.api('reports/tax-bupot-update', {
                    method: 'POST',
                    body: {
                        invoice_id: row.id,
                        pph23_bupot_status: document.getElementById('bp-modal-status').value,
                        pph23_nominal: parseFloat(document.getElementById('bp-modal-nom').value) || 0,
                        pph23_bupot_tanggal: document.getElementById('bp-modal-tgl').value,
                        pph23_bupot_nomor: document.getElementById('bp-modal-no').value.trim()
                    }
                });
                App.btnLoading(saveBtn, false);
                if (saveRes?.success) {
                    App.closeModal();
                    App.toast(saveRes.message, 'success');
                    renderTaxBupotSection(mountEl, tahun);
                }
            });
        });
    });
}
