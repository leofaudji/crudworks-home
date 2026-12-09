// assets/js/core/bank-reconcile.js — Modal Rekonsiliasi Mutasi Bank & Impor CSV

export async function openBankReconcileModal(onChanged) {
    const bankRes = await App.api('bank-accounts?status=aktif');
    const banks = bankRes?.success ? (bankRes.data || []) : [];
    const bankOpts = banks.length
        ? banks.map((b, idx) => `<option value="${b.id}" ${idx === 0 ? 'selected' : ''}>${App.escapeHtml(b.nama_bank)} (${App.escapeHtml(b.nomor_rekening || '-')})</option>`).join('')
        : '<option value="">Belum ada rekening aktif</option>';

    App.openModal(`
        <div class="flex flex-col max-h-[88vh]">
            <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div>
                    <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <i class="ri-exchange-funds-line text-emerald-600"></i>
                        <span>Rekonsiliasi Mutasi Bank</span>
                    </h3>
                    <p class="text-xs text-slate-500 mt-0.5">Impor mutasi CSV rekening, cocokkan otomatis, dan catat pembayaran faktur dalam 1 klik.</p>
                </div>
                <button type="button" onclick="App.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-700" title="Tutup">
                    <i class="ri-close-line text-lg"></i>
                </button>
            </div>

            <div class="p-6 space-y-5 overflow-y-auto">
                <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Rekening Bank</label>
                            <select id="rec-bank-id" class="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">${bankOpts}</select>
                        </div>
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-1.5">
                                <label class="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">Unggah CSV (tgl, deskripsi, tipe, nominal)</label>
                                <button type="button" id="btn-rec-sample-csv" class="text-[11px] font-semibold text-primary-600 hover:underline whitespace-nowrap shrink-0">Unduh Contoh</button>
                            </div>
                            <div class="flex items-center gap-2">
                                <label for="rec-csv-file" class="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 shrink-0 transition">
                                    <i class="ri-upload-2-line text-primary-600"></i><span>Pilih File CSV</span>
                                </label>
                                <span id="rec-csv-filename" class="text-xs text-slate-400 truncate">Belum ada file dipilih</span>
                                <input type="file" id="rec-csv-file" accept=".csv,text/csv" class="hidden">
                            </div>
                        </div>
                    </div>

                    <textarea id="rec-csv-paste" rows="3" placeholder="Atau tempel baris CSV: 2026-12-09,TRSF INV-202612-0001,kredit,1500000"
                              class="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"></textarea>

                    <div class="flex justify-end">
                        <button type="button" id="btn-rec-import" class="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition">
                            <i class="ri-download-cloud-2-line"></i><span>Impor Mutasi</span>
                        </button>
                    </div>
                </div>

                <div class="space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-800 dark:text-slate-200">Daftar Mutasi</span>
                            <select id="rec-status-filter" class="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                                <option value="">Semua Status</option>
                                <option value="unmatched">Belum Cocok</option>
                                <option value="matched">Sudah Cocok</option>
                                <option value="ignored">Diabaikan</option>
                            </select>
                        </div>
                        <button type="button" id="btn-rec-automatch" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition">
                            <i class="ri-magic-line"></i><span>Cocokkan Otomatis</span>
                        </button>
                    </div>

                    <div id="rec-mutations-list" class="space-y-2 max-h-64 overflow-y-auto text-xs">
                        <div class="text-center text-slate-400 py-6">Memuat mutasi...</div>
                    </div>
                </div>
            </div>
        </div>
    `, 'max-w-3xl');

    const parseCsvText = (txt) => txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
        const cols = line.split(/[,;]/).map((c) => c.trim().replace(/^"|"$/g, ''));
        if (cols.length < 4 || isNaN(parseFloat(cols[3].replace(/[^0-9.-]/g, '')))) return null;
        return {
            tanggal_transaksi: cols[0],
            deskripsi: cols[1],
            tipe: cols[2].toLowerCase().includes('deb') ? 'debit' : 'kredit',
            nominal: Math.abs(parseFloat(cols[3].replace(/[^0-9.-]/g, '')) || 0),
            referensi: cols[4] || ''
        };
    }).filter(Boolean);

    const loadMutations = async () => {
        const pmId = document.getElementById('rec-bank-id')?.value || '';
        const status = document.getElementById('rec-status-filter')?.value || '';
        const res = await App.api(`bank-accounts/mutations?payment_method_id=${encodeURIComponent(pmId)}&status=${encodeURIComponent(status)}`, { cache: false });
        const el = document.getElementById('rec-mutations-list');
        if (!el) return;
        const rows = res?.success ? (res.data || []) : [];
        if (!rows.length) {
            el.innerHTML = '<div class="py-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">Belum ada data mutasi untuk filter ini.</div>';
            return;
        }
        el.innerHTML = rows.map((m) => {
            const badge = m.status === 'matched'
                ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">COCOK (${App.escapeHtml(m.matched_type || '')}: ${App.escapeHtml(m.matched_label || '#' + m.matched_id)})</span>`
                : (m.status === 'ignored'
                    ? '<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">DIABAIKAN</span>'
                    : '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">BELUM COCOK</span>');
            const canCreatePayment = m.status === 'matched' && m.tipe === 'kredit' && m.matched_type === 'invoice' && m.matched_id;
            return `
                <div class="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-mono text-[11px] text-slate-500">${App.escapeHtml(m.tanggal_transaksi)}</span>
                            <span class="font-bold text-slate-800 dark:text-slate-100">${App.escapeHtml(m.deskripsi)}</span>
                            ${badge}
                        </div>
                        <div class="font-mono text-xs mt-0.5 ${m.tipe === 'kredit' ? 'text-emerald-600' : 'text-rose-600'} font-bold tabular-nums">
                            ${m.tipe === 'kredit' ? '+' : '-'} ${App.formatIDR(m.nominal)}
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${canCreatePayment ? `<button type="button" data-create-pay="${m.id}" class="px-2.5 py-1 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold text-[11px]">Catat Pembayaran</button>` : ''}
                        ${m.status === 'unmatched' ? `
                            <button type="button" data-rec-act="matched" data-rec-id="${m.id}" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-[11px]">Tandai Cocok</button>
                            <button type="button" data-rec-act="ignored" data-rec-id="${m.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold text-[11px]">Abaikan</button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        el.querySelectorAll('[data-rec-act]').forEach((b) => {
            b.addEventListener('click', async () => {
                const r = await App.api('bank-accounts/mutations/reconcile', {
                    method: 'POST',
                    body: { id: Number(b.dataset.recId), status: b.dataset.recAct }
                });
                if (r?.success) { App.toast(r.message, 'success'); loadMutations(); }
            });
        });

        el.querySelectorAll('[data-create-pay]').forEach((b) => {
            b.addEventListener('click', async () => {
                App.btnLoading(b, true, 'Mencatat...');
                const r = await App.api('bank-accounts/mutations/create-payment', {
                    method: 'POST',
                    body: { mutation_id: Number(b.dataset.createPay) }
                });
                App.btnLoading(b, false);
                if (r?.success) {
                    App.toast(r.message, 'success');
                    loadMutations();
                    onChanged?.();
                }
            });
        });
    };

    document.getElementById('rec-bank-id')?.addEventListener('change', loadMutations);
    document.getElementById('rec-status-filter')?.addEventListener('change', loadMutations);
    document.getElementById('btn-rec-sample-csv')?.addEventListener('click', () => {
        App.exportCsv(
            'contoh_mutasi_bank.csv',
            ['tanggal_transaksi', 'deskripsi', 'tipe', 'nominal', 'referensi'],
            [[new Date().toISOString().slice(0, 10), 'TRSF INV-202612-0001', 'kredit', '1500000', 'REF001']]
        );
    });
    document.getElementById('rec-csv-file')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        const nameEl = document.getElementById('rec-csv-filename');
        if (nameEl) nameEl.textContent = f ? f.name : 'Belum ada file dipilih';
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => { document.getElementById('rec-csv-paste').value = String(reader.result || ''); };
        reader.readAsText(f);
    });
    document.getElementById('btn-rec-import')?.addEventListener('click', async () => {
        const pmId = document.getElementById('rec-bank-id')?.value;
        const rows = parseCsvText(document.getElementById('rec-csv-paste')?.value || '');
        const r = await App.api('bank-accounts/mutations/import', { method: 'POST', body: { payment_method_id: pmId, rows } });
        if (r?.success) { App.toast(r.message, 'success'); loadMutations(); }
    });
    document.getElementById('btn-rec-automatch')?.addEventListener('click', async () => {
        const pmId = document.getElementById('rec-bank-id')?.value;
        const r = await App.api('bank-accounts/mutations/auto-match', { method: 'POST', body: { payment_method_id: pmId } });
        if (r?.success) { App.toast(r.message, 'success'); loadMutations(); }
    });

    loadMutations();
}
