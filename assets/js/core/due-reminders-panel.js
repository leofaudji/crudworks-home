// assets/js/core/due-reminders-panel.js — Modal Pengingat Jatuh Tempo Terjadwal (Faktur, Domain/SSL, Kontrak)

const STAGE_BADGES = {
    'H-7': 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    'H-3': 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    'H0': 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
    'H+1': 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
};

export async function openDueRemindersModal() {
    App.openModal(`
        <div class="p-6 space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                    <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <i class="ri-alarm-warning-line text-amber-500"></i> Pengingat Jatuh Tempo Terjadwal
                    </h3>
                    <p class="text-xs text-slate-500">Pindai faktur, perpanjangan domain/SSL &amp; kontrak (H-7, H-3, H0, H+1) dengan proteksi anti-duplikat.</p>
                </div>
                <button type="button" onclick="App.closeModal()" class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                    <i class="ri-close-line text-lg"></i>
                </button>
            </div>
            <div id="due-rem-body" class="text-xs space-y-4">
                <div class="py-8 text-center text-slate-400">Memindai kandidat jatuh tempo...</div>
            </div>
        </div>
    `, 'max-w-3xl');

    const renderBody = async () => {
        const bodyEl = document.getElementById('due-rem-body');
        if (!bodyEl) return;
        const res = await App.api('notifications/due-reminders', { cache: false });
        const pending = res?.success ? (res.data?.pending || []) : [];
        const logs = res?.success ? (res.data?.recent_logs || []) : [];

        bodyEl.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
                <span class="font-semibold text-slate-700 dark:text-slate-200">Kandidat belum dikirim: <b class="font-mono">${pending.length}</b> item</span>
                <button type="button" id="btn-run-due-rem" ${pending.length === 0 ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5">
                    <i class="ri-send-plane-line"></i><span>Kirim &amp; Catat Semua</span>
                </button>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Antrean Pengingat Aktif</div>
                <div class="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    ${pending.length ? pending.map((p) => `
                        <div class="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900">
                            <div class="min-w-0">
                                <div class="font-semibold text-slate-800 dark:text-slate-200 truncate">${App.escapeHtml(p.summary)}</div>
                                <div class="text-[11px] text-slate-400 font-mono mt-0.5">${App.escapeHtml(p.email || p.telepon || 'Notifikasi Sistem')} · Target ${App.formatDate(p.target_date)}</div>
                            </div>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${STAGE_BADGES[p.reminder_stage] || 'bg-slate-100 text-slate-600'}">${App.escapeHtml(p.reminder_stage)}</span>
                        </div>
                    `).join('') : '<div class="p-4 text-center text-slate-400">Semua pengingat jatuh tempo pada tahap saat ini sudah terkirim.</div>'}
                </div>
            </div>
            <div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Riwayat Pengiriman Terakhir (${logs.length})</div>
                <div class="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    ${logs.length ? logs.map((l) => `
                        <div class="p-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 text-[11px]">
                            <div class="min-w-0 truncate text-slate-700 dark:text-slate-300">${App.escapeHtml(l.summary)}</div>
                            <span class="font-mono text-slate-400 shrink-0">${App.escapeHtml(l.channel)} · ${App.formatDateTime(l.sent_at)}</span>
                        </div>
                    `).join('') : '<div class="p-4 text-center text-slate-400">Belum ada riwayat log pengingat.</div>'}
                </div>
            </div>
        `;

        document.getElementById('btn-run-due-rem')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            App.btnLoading(btn, true, 'Mengirim...');
            const r = await App.api('notifications/run-due-reminders', { method: 'POST', body: {} });
            App.btnLoading(btn, false);
            if (r?.success) {
                App.toast(r.message, 'success');
                App.loadNotifications?.(true);
                renderBody();
            }
        });
    };

    renderBody();
}
