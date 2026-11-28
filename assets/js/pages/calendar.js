// assets/js/pages/calendar.js — Kalender Operasional Terpadu (Full Window Tanpa Scroll)
import { App } from '../app.js';

let currentMonth = new Date().toISOString().slice(0, 7);
let activeType = 'all';
let calendarEvents = [];

const TYPE_META = {
    invoice: { label: 'Faktur Jatuh Tempo', chip: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800', dot: 'bg-rose-500', icon: 'ri-file-list-3-line' },
    milestone: { label: 'Termin Proyek', chip: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800', dot: 'bg-indigo-500', icon: 'ri-git-branch-line' },
    recurring: { label: 'Tagihan Berulang', chip: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800', dot: 'bg-amber-500', icon: 'ri-repeat-line' },
    maintenance: { label: 'Domain & SLA', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800', dot: 'bg-emerald-500', icon: 'ri-shield-check-line' }
};

export async function init(container) {
    container.innerHTML = `
        <div class="lg:h-[calc(100vh-148px)] flex flex-col gap-3 animate-fadeIn">
            <div class="flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div class="flex flex-wrap items-center gap-3">
                    <h1 class="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">Kalender Operasional</h1>
                    <div id="cal-filter-bar" class="flex flex-wrap items-center gap-1.5"></div>
                </div>
                <div class="flex items-center gap-1.5">
                    <button type="button" id="cal-agenda-modal-btn" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition">
                        <i class="ri-list-check-2 text-primary-600"></i>
                        <span id="cal-agenda-count">0 Agenda</span>
                    </button>
                    <button type="button" id="cal-prev-btn" class="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200" title="Bulan Sebelumnya" aria-label="Bulan Sebelumnya">
                        <i class="ri-arrow-left-s-line text-base"></i>
                    </button>
                    <div id="cal-month-label" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white min-w-[125px] text-center">...</div>
                    <button type="button" id="cal-next-btn" class="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200" title="Bulan Berikutnya" aria-label="Bulan Berikutnya">
                        <i class="ri-arrow-right-s-line text-base"></i>
                    </button>
                    <button type="button" id="cal-today-btn" class="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold transition">Bulan Ini</button>
                </div>
            </div>

            <!-- Full-Height Calendar Grid -->
            <div class="flex-1 min-h-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm flex flex-col">
                <div class="grid grid-cols-7 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-500 text-center shrink-0">
                    <div class="py-2">Sen</div>
                    <div class="py-2">Sel</div>
                    <div class="py-2">Rab</div>
                    <div class="py-2">Kam</div>
                    <div class="py-2">Jum</div>
                    <div class="py-2 text-amber-600">Sab</div>
                    <div class="py-2 text-rose-500">Min</div>
                </div>
                <div id="cal-grid-body" class="flex-1 min-h-0 grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800" style="grid-auto-rows: 1fr;"></div>
            </div>
        </div>
    `;

    const shiftMonth = (delta) => {
        const [y, m] = currentMonth.split('-').map(Number);
        const dt = new Date(y, m - 1 + delta, 1);
        currentMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        loadCalendar();
    };

    container.querySelector('#cal-prev-btn')?.addEventListener('click', () => shiftMonth(-1));
    container.querySelector('#cal-next-btn')?.addEventListener('click', () => shiftMonth(1));
    container.querySelector('#cal-today-btn')?.addEventListener('click', () => {
        currentMonth = new Date().toISOString().slice(0, 7);
        loadCalendar();
    });
    container.querySelector('#cal-agenda-modal-btn')?.addEventListener('click', openMonthlyAgendaModal);

    await loadCalendar();
}

async function loadCalendar() {
    const [y, m] = currentMonth.split('-').map(Number);
    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const labelEl = document.getElementById('cal-month-label');
    if (labelEl) labelEl.textContent = `${monthNames[m - 1] || ''} ${y}`;

    const res = await App.api(`calendar?month=${currentMonth}`, { cache: false });
    if (!res || !res.success || !res.data) {
        App.toast('Gagal memuat data kalender operasional', 'error');
        return;
    }

    calendarEvents = res.data.events || [];
    const sum = res.data.summary || {};
    const filtered = activeType === 'all' ? calendarEvents : calendarEvents.filter((e) => e.type === activeType);
    const countEl = document.getElementById('cal-agenda-count');
    if (countEl) countEl.textContent = `${filtered.length} Agenda`;

    const filterBar = document.getElementById('cal-filter-bar');
    if (filterBar) {
        const pills = [
            { id: 'all', label: `Semua (${sum.total || 0})` },
            ...Object.entries(TYPE_META).map(([k, meta]) => ({ id: k, label: `${meta.label} (${sum[k] || 0})`, dot: meta.dot }))
        ];
        filterBar.innerHTML = pills.map((p) => `
            <button type="button" data-cal-filter="${p.id}"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition ${activeType === p.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'}">
                ${p.dot ? `<span class="w-2 h-2 rounded-full ${p.dot}"></span>` : ''}
                <span>${p.label}</span>
            </button>
        `).join('');
        filterBar.querySelectorAll('[data-cal-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeType = btn.dataset.calFilter;
                loadCalendar();
            });
        });
    }

    renderCalendarGrid(y, m, filtered);
}

function renderCalendarGrid(year, month, filtered) {
    const grid = document.getElementById('cal-grid-body');
    if (!grid) return;

    const byDate = {};
    filtered.forEach((ev) => {
        if (!byDate[ev.date]) byDate[ev.date] = [];
        byDate[ev.date].push(ev);
    });

    const firstDay = new Date(year, month - 1, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month, 0).getDate();
    const todayStr = new Date().toISOString().slice(0, 10);

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
        cells.push('<div class="bg-slate-50/50 dark:bg-slate-950/40 p-1.5 overflow-hidden"></div>');
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvents = byDate[dateStr] || [];
        const isToday = dateStr === todayStr;
        cells.push(`
            <div data-cal-day="${dateStr}" class="p-1.5 overflow-hidden ${dayEvents.length ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40' : ''} transition flex flex-col gap-1 min-h-[72px] lg:min-h-0">
                <div class="flex items-center justify-between shrink-0">
                    <span class="w-5 h-5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${isToday ? 'bg-primary-600 text-white' : 'text-slate-700 dark:text-slate-300'}">${day}</span>
                    ${dayEvents.length > 2 ? `<span class="text-[10px] font-mono font-bold text-slate-400">+${dayEvents.length - 2}</span>` : ''}
                </div>
                <div class="space-y-0.5 overflow-hidden">
                    ${dayEvents.slice(0, 2).map((ev) => {
                        const meta = TYPE_META[ev.type] || TYPE_META.invoice;
                        return `<div class="px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate ${meta.chip}" title="${App.escapeHtml(ev.title)}">${App.escapeHtml(ev.title)}</div>`;
                    }).join('')}
                </div>
            </div>
        `);
    }

    const remainder = (7 - (cells.length % 7)) % 7;
    for (let i = 0; i < remainder; i++) {
        cells.push('<div class="bg-slate-50/50 dark:bg-slate-950/40 p-1.5 overflow-hidden"></div>');
    }

    grid.innerHTML = cells.join('');
    grid.querySelectorAll('[data-cal-day]').forEach((cell) => {
        cell.addEventListener('click', () => {
            const dStr = cell.dataset.calDay;
            const list = byDate[dStr] || [];
            if (!list.length) return;
            openAgendaModal(`Agenda Tanggal ${App.formatDate(dStr)}`, list);
        });
    });
}

function openMonthlyAgendaModal() {
    const filtered = activeType === 'all' ? calendarEvents : calendarEvents.filter((e) => e.type === activeType);
    openAgendaModal('Daftar Agenda Bulan Ini', filtered, true);
}

function openAgendaModal(title, list, showDate = false) {
    App.openModal(`
        <div class="p-6 flex flex-col max-h-[82vh] text-xs">
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <h3 class="text-base font-bold text-slate-900 dark:text-white">${App.escapeHtml(title)}</h3>
                <button type="button" onclick="App.closeModal()" class="text-slate-400 hover:text-slate-600" aria-label="Tutup"><i class="ri-close-line text-xl"></i></button>
            </div>
            <div class="flex-1 overflow-y-auto pt-3 space-y-2.5">
                ${list.length ? list.map((ev) => {
                    const meta = TYPE_META[ev.type] || TYPE_META.invoice;
                    return `
                        <a href="${ev.url}" onclick="App.closeModal()" class="block p-3 rounded-2xl border ${meta.chip} hover:shadow-xs transition">
                            <div class="flex items-center justify-between gap-2">
                                <span class="font-bold flex items-center gap-1.5"><i class="${meta.icon}"></i>${meta.label}${showDate ? ` · ${App.formatDate(ev.date)}` : ''}</span>
                                <span class="text-[10px] font-semibold">Buka Modul &rarr;</span>
                            </div>
                            <div class="font-bold text-slate-900 dark:text-white mt-1">${App.escapeHtml(ev.title)}</div>
                            <div class="text-[11px] opacity-80 mt-0.5">${App.escapeHtml(ev.subtitle)}</div>
                        </a>
                    `;
                }).join('') : '<div class="py-8 text-center text-slate-400">Tidak ada agenda operasional pada bulan ini.</div>'}
            </div>
        </div>
    `);
}
