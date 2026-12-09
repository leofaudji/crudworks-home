// assets/js/core/ticket-conversions.js — Konversi Tiket ke Kanban, SPH & Faktur Tagihan

export async function runConvertTicketToTask(ticketId, clientId, defaultProjectId, nomorTiket, judul, onDone) {
    const pRes = await App.api('projects?all=1');
    const allProjs = pRes?.data || [];
    const clientProjs = allProjs.filter((p) => Number(p.client_id) === Number(clientId));
    const list = clientProjs.length > 0 ? clientProjs : allProjs;

    if (list.length === 0) {
        App.toast('Belum ada proyek terdaftar untuk membuat tugas Kanban', 'warning');
        return;
    }

    const { value: formVal } = await Swal.fire({
        title: 'Masukkan ke Kanban',
        html: `
            <div class="text-left space-y-3 text-xs">
                <div class="p-2.5 bg-slate-100 rounded-xl font-medium text-slate-700">[${App.escapeHtml(nomorTiket)}] ${App.escapeHtml(judul)}</div>
                <div>
                    <label class="block font-bold text-slate-600 mb-1">Proyek Target *</label>
                    <select id="swal-tkt-proj" class="w-full px-3 py-2 border rounded-xl text-xs">
                        ${list.map((p) => `<option value="${p.id}" ${Number(defaultProjectId) === Number(p.id) ? 'selected' : ''}>${App.escapeHtml(p.nama_project)} (${App.escapeHtml(p.kode_project)})</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label class="block font-bold text-slate-600 mb-1">Estimasi Jam Kerja</label>
                    <input id="swal-tkt-jam" type="number" min="0.5" step="0.5" value="2" class="w-full px-3 py-2 border rounded-xl font-mono text-xs">
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Buat Tugas Kanban',
        cancelButtonText: 'Batal',
        preConfirm: () => ({
            project_id: document.getElementById('swal-tkt-proj').value,
            estimasi_jam: document.getElementById('swal-tkt-jam').value || 2
        })
    });

    if (!formVal) return;
    const res = await App.api(`tickets/${ticketId}/convert-task`, { method: 'POST', body: formVal });
    if (res && res.success) {
        App.toast(res.message, 'success');
        onDone?.();
        App.loadNotifications?.(true);
    }
}

export async function runConvertTicketToQuotation(ticketId, nomorTiket, judul, onDone) {
    const { value: formVal } = await Swal.fire({
        title: 'Buat Surat Penawaran (SPH)',
        html: `
            <div class="text-left space-y-3 text-xs">
                <div>
                    <label class="block font-bold text-slate-600 mb-1">Deskripsi Item Penawaran *</label>
                    <input id="swal-sph-desc" type="text" value="[${App.escapeHtml(nomorTiket)}] Penyesuaian / Fitur: ${App.escapeHtml(judul)}" class="w-full px-3 py-2 border rounded-xl text-xs">
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-bold text-slate-600 mb-1">Estimasi Nilai (IDR) *</label>
                        <input id="swal-sph-nom" type="number" min="1000" step="1000" placeholder="750000" class="w-full px-3 py-2 border rounded-xl font-mono text-xs">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-600 mb-1">Berlaku (Hari)</label>
                        <input id="swal-sph-due" type="number" min="1" value="14" class="w-full px-3 py-2 border rounded-xl font-mono text-xs">
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Buat Draft SPH',
        cancelButtonText: 'Batal',
        preConfirm: () => {
            const deskripsi = document.getElementById('swal-sph-desc').value.trim();
            const nominal = parseFloat(document.getElementById('swal-sph-nom').value);
            const berlaku_hari = parseInt(document.getElementById('swal-sph-due').value, 10) || 14;
            if (!deskripsi || !nominal || nominal <= 0) {
                Swal.showValidationMessage('Deskripsi dan estimasi nilai > 0 wajib diisi');
                return false;
            }
            return { deskripsi, nominal, berlaku_hari };
        }
    });

    if (!formVal) return;
    const res = await App.api(`tickets/${ticketId}/convert-quotation`, { method: 'POST', body: formVal });
    if (res && res.success) {
        App.toast(res.message, 'success');
        onDone?.('logs');
    }
}

export async function runConvertTicketToInvoice(ticketId, nomorTiket, judul, onDone) {
    const { value: formVal } = await Swal.fire({
        title: 'Terbitkan Faktur Tambahan',
        html: `
            <div class="text-left space-y-3 text-xs">
                <div>
                    <label class="block font-bold text-slate-600 mb-1">Deskripsi Item Tagihan *</label>
                    <input id="swal-inv-desc" type="text" value="[${App.escapeHtml(nomorTiket)}] Fitur Tambahan: ${App.escapeHtml(judul)}" class="w-full px-3 py-2 border rounded-xl text-xs">
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block font-bold text-slate-600 mb-1">Nominal (IDR) *</label>
                        <input id="swal-inv-nom" type="number" min="1000" step="1000" placeholder="500000" class="w-full px-3 py-2 border rounded-xl font-mono text-xs">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-600 mb-1">Jatuh Tempo (Hari)</label>
                        <input id="swal-inv-due" type="number" min="1" value="14" class="w-full px-3 py-2 border rounded-xl font-mono text-xs">
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Terbitkan Faktur',
        cancelButtonText: 'Batal',
        preConfirm: () => {
            const deskripsi = document.getElementById('swal-inv-desc').value.trim();
            const nominal = parseFloat(document.getElementById('swal-inv-nom').value);
            const jatuh_tempo_hari = parseInt(document.getElementById('swal-inv-due').value, 10) || 14;
            if (!deskripsi || !nominal || nominal <= 0) {
                Swal.showValidationMessage('Deskripsi dan nominal > 0 wajib diisi');
                return false;
            }
            return { deskripsi, nominal, jatuh_tempo_hari };
        }
    });

    if (!formVal) return;
    const res = await App.api(`tickets/${ticketId}/convert-invoice`, { method: 'POST', body: formVal });
    if (res && res.success) {
        App.toast(res.message, 'success');
        onDone?.('logs');
        App.loadNotifications?.(true);
    }
}
