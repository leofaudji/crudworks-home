// assets/js/core/email-sender.js — Dialog & Helper Terpadu Kirim Email (Single & Bulk, dengan CC & Lampiran PDF)
const getApp = () => window.App;

export async function blobToBase64(blob) {
    if (!blob) return '';
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = () => reject(new Error('Gagal membaca blob PDF'));
        reader.readAsDataURL(blob);
    });
}

async function buildPdfAttachmentPayload(buildPdf) {
    if (typeof buildPdf !== 'function') return {};
    try {
        const pdfRes = await buildPdf();
        if (pdfRes?.blob) {
            const pdfBase64 = await blobToBase64(pdfRes.blob);
            if (pdfRes.blobUrl) URL.revokeObjectURL(pdfRes.blobUrl);
            if (pdfBase64) {
                return { pdf_base64: pdfBase64, pdf_filename: pdfRes.filename };
            }
        }
    } catch (err) {
        console.warn('Gagal menyiapkan lampiran PDF:', err);
    }
    return {};
}

export async function promptSendEmail({
    title = 'Kirim via Email?',
    text = 'Dokumen PDF resmi akan dikirimkan ke email klien via SMTP.',
    defaultCc = '',
    endpoint = '',
    buildPdf = null,
    onSuccess = null
} = {}) {
    const App = getApp();
    const ccResult = await App.prompt({
        title,
        text,
        icon: 'question',
        label: 'CC Email (Opsional, pisahkan dengan koma)',
        placeholder: 'finance@klien.com, pic@klien.com',
        value: defaultCc || '',
        required: false,
        confirmBtnText: 'Kirim Email',
        cancelBtnText: 'Batal'
    });
    if (ccResult === null) return false;
    const ccValue = ccResult;

    App.toast('Menyiapkan PDF & mengirim email...', 'info');
    const payload = await buildPdfAttachmentPayload(buildPdf);
    if (ccValue) payload.cc_email = ccValue;

    const res = await App.api(endpoint, { method: 'POST', body: payload });
    if (res && res.success) {
        App.toast(res.message, 'success');
        if (typeof onSuccess === 'function') onSuccess(res);
        return true;
    }
    return false;
}

/**
 * Pasang checkbox pemilihan baris + toolbar Kirim Email Massal pada tabel modul apa pun.
 * Setiap <tr> data cukup memiliki atribut data-bulk-id="<id>".
 */
export function attachBulkEmail({
    tableEl,
    itemLabel = 'dokumen',
    onSend,
    onComplete = null
} = {}) {
    if (!tableEl || typeof onSend !== 'function') return;
    const App = getApp();

    const theadTr = tableEl.querySelector('thead tr');
    if (theadTr && !theadTr.querySelector('.bulk-th-check')) {
        const th = document.createElement('th');
        th.className = 'bulk-th-check py-3.5 pl-5 pr-2 w-10 text-center';
        th.dataset.dtOrigCol = '-1';
        th.dataset.nosort = '1';
        th.innerHTML = '<input type="checkbox" data-bulk-select-all="1" title="Pilih semua di halaman ini" aria-label="Pilih semua" class="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 cursor-pointer">';
        theadTr.insertBefore(th, theadTr.firstChild);
    }

    const tbody = tableEl.querySelector('tbody');
    if (!tbody) return;

    tbody.querySelectorAll('tr').forEach((tr) => {
        const id = tr.getAttribute('data-bulk-id');
        if (!id) {
            const emptyTd = tr.querySelector('td[colspan]');
            if (emptyTd) emptyTd.colSpan = Math.max(Number(emptyTd.colSpan || 1), (theadTr?.children.length || 7));
            return;
        }
        if (!tr.querySelector('.bulk-td-check')) {
            const td = document.createElement('td');
            td.className = 'bulk-td-check py-3.5 pl-5 pr-2 w-10 text-center align-middle';
            td.dataset.dtOrigCol = '-1';
            td.innerHTML = `<input type="checkbox" data-bulk-row-id="${App.escapeHtml(id)}" aria-label="Pilih baris ${App.escapeHtml(id)}" class="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 cursor-pointer">`;
            tr.insertBefore(td, tr.firstChild);
        }
        Array.from(tr.children).filter((c) => !c.classList.contains('bulk-td-check')).forEach((c, idx) => {
            if (c.dataset.dtOrigCol === undefined) c.dataset.dtOrigCol = String(idx);
        });
    });

    const card = tableEl.closest('.overflow-x-auto')?.parentElement || tableEl.parentElement;
    let bar = card.querySelector('[data-bulk-email-bar="1"]');
    if (!bar) {
        bar = document.createElement('div');
        bar.setAttribute('data-bulk-email-bar', '1');
        bar.className = 'hidden px-5 py-3 bg-indigo-50/90 dark:bg-indigo-950/50 border-b border-indigo-200/80 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-3';
        bar.innerHTML = `
            <div class="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                <i class="ri-checkbox-multiple-line text-base text-indigo-600 dark:text-indigo-400"></i>
                <span data-bulk-count-text>0 ${App.escapeHtml(itemLabel)} dipilih</span>
            </div>
            <div class="flex items-center gap-2">
                <button type="button" data-bulk-clear="1" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700">Batal</button>
                <button type="button" data-bulk-send-btn="1" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs">
                    <i class="ri-mail-send-line"></i><span>Kirim Email Massal</span>
                </button>
            </div>
        `;
        card.insertBefore(bar, card.firstChild);
    }

    const syncBar = () => {
        const checked = Array.from(tbody.querySelectorAll('input[data-bulk-row-id]:checked'));
        const allBoxes = tbody.querySelectorAll('input[data-bulk-row-id]');
        const selectAll = theadTr?.querySelector('input[data-bulk-select-all]');
        if (selectAll) {
            selectAll.checked = allBoxes.length > 0 && checked.length === allBoxes.length;
            selectAll.indeterminate = checked.length > 0 && checked.length < allBoxes.length;
        }
        const txtEl = bar.querySelector('[data-bulk-count-text]');
        if (txtEl) txtEl.textContent = `${checked.length} ${itemLabel} dipilih`;
        bar.classList.toggle('hidden', checked.length === 0);
    };

    if (tableEl.dataset.bulkBound !== '1') {
        tableEl.dataset.bulkBound = '1';
        tableEl.addEventListener('change', (e) => {
            if (e.target.matches('[data-bulk-select-all]')) {
                const on = e.target.checked;
                tableEl.querySelectorAll('tbody input[data-bulk-row-id]').forEach((cb) => { cb.checked = on; });
                syncBar();
            } else if (e.target.matches('[data-bulk-row-id]')) {
                syncBar();
            }
        });
    }

    bar.querySelector('[data-bulk-clear]').onclick = () => {
        tbody.querySelectorAll('input[data-bulk-row-id]').forEach((cb) => { cb.checked = false; });
        syncBar();
    };

    bar.querySelector('[data-bulk-send-btn]').onclick = async (e) => {
        const sendBtn = e.currentTarget;
        const ids = Array.from(tbody.querySelectorAll('input[data-bulk-row-id]:checked')).map((cb) => cb.dataset.bulkRowId);
        if (!ids.length) return;

        const App = getApp();
    const ccResult = await App.prompt({
            title: `Kirim ${ids.length} Email ${itemLabel}?`,
            text: `Seluruh ${ids.length} ${itemLabel} terpilih beserta lampiran PDF akan dikirim ke email masing-masing klien.`,
            icon: 'question',
            label: 'CC Email untuk Semua (Opsional, pisahkan dengan koma)',
            placeholder: 'finance@klien.com, pic@klien.com',
            value: '',
            required: false,
            confirmBtnText: `Kirim ${ids.length} Email`,
            cancelBtnText: 'Batal'
        });
        if (ccResult === null) return;

        App.btnLoading(sendBtn, true);
        let sent = 0;
        let failed = 0;
        for (let i = 0; i < ids.length; i++) {
            App.toast(`Mengirim email ${i + 1} dari ${ids.length}...`, 'info');
            try {
                const ok = await onSend(ids[i], ccResult);
                if (ok) sent++;
                else failed++;
            } catch (_) {
                failed++;
            }
        }
        App.btnLoading(sendBtn, false);

        tbody.querySelectorAll('input[data-bulk-row-id]').forEach((cb) => { cb.checked = false; });
        syncBar();

        if (failed === 0) {
            App.toast(`${sent} email ${itemLabel} berhasil dikirim`, 'success');
        } else {
            App.toast(`Selesai: ${sent} terkirim, ${failed} gagal (cek Outbox Gagal)`, 'warning');
        }
        if (typeof onComplete === 'function') onComplete({ sent, failed });
    };

    syncBar();
}
