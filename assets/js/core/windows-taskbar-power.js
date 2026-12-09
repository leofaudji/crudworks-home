// assets/js/core/windows-taskbar-power.js — Tab Overflow Switcher, Quick Create, Tray Status & Scroll Memory
import { escapeHtml } from './utils.js';
import { positionFloating } from './floating.js';

const _scrollMemory = new Map();
let _powerBound = false;
let _lastKnownHash = (window.location.hash || '#/dashboard').split('?')[0];

const QUICK_CREATE_ITEMS = [
    { label: 'Faktur Tagihan', icon: 'ri-bill-line', color: 'text-emerald-600', hash: '#/invoices', btnIds: ['btn-new-invoice', 'btn-add-invoice'] },
    { label: 'Surat Penawaran (SPH)', icon: 'ri-file-paper-2-line', color: 'text-amber-600', hash: '#/quotations', btnIds: ['btn-new-quotation', 'btn-add-quotation'] },
    { label: 'Catat Pengeluaran', icon: 'ri-wallet-line', color: 'text-rose-600', hash: '#/expenses', btnIds: ['btn-add-expense', 'btn-new-expense'] },
    { label: 'Tiket Support', icon: 'ri-customer-service-2-line', color: 'text-indigo-600', hash: '#/tickets', btnIds: ['btn-new-ticket', 'btn-add-ticket'] },
    { label: 'Log Jam Kerja', icon: 'ri-time-line', color: 'text-sky-600', hash: '#/timesheets', btnIds: ['btn-add-timesheet', 'btn-new-timesheet'] },
    { label: 'Pelanggan Baru', icon: 'ri-building-2-line', color: 'text-primary-600', hash: '#/clients', btnIds: ['btn-add-client', 'btn-new-client'] }
];

function _closePowerMenus() {
    document.getElementById('taskbar-tab-switcher-menu')?.remove();
    document.getElementById('taskbar-quick-create-menu')?.remove();
}

function _triggerQuickNewButton(btnIds) {
    if (!Array.isArray(btnIds) || !btnIds.length) return;
    let tries = 0;
    const timer = setInterval(() => {
        tries++;
        for (const id of btnIds) {
            const el = document.getElementById(id);
            if (el && el.offsetParent !== null) {
                clearInterval(timer);
                el.click();
                return;
            }
        }
        if (tries >= 20) clearInterval(timer);
    }, 100);
}

// 1. Tab Overflow Switcher
export function ensureTabSwitcherButton(nav) {
    const tabsEl = document.getElementById('taskbar-pinned-apps');
    if (!tabsEl || !tabsEl.parentElement) return;
    let btn = document.getElementById('taskbar-tab-switcher-btn');
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'taskbar-tab-switcher-btn';
        btn.className = 'hidden shrink-0 w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition mr-1';
        btn.title = 'Daftar Semua Tab Terbuka';
        btn.setAttribute('aria-label', 'Daftar semua tab terbuka');
        btn.innerHTML = '<i class="ri-arrow-down-s-line text-base"></i>';
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const existing = document.getElementById('taskbar-tab-switcher-menu');
            _closePowerMenus();
            if (existing) return;

            nav._initOpenedWindowsTabs();
            const cur = (nav.currentRoute || '#/dashboard').split('?')[0];
            const menu = document.createElement('div');
            menu.id = 'taskbar-tab-switcher-menu';
            menu.className = 'core-popover fixed z-[140] w-64 p-1.5 text-xs';
            menu.innerHTML = `
                <div class="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
                    <span>Tab Terbuka (${nav.openedWindowsTabs.length})</span>
                    ${nav.openedWindowsTabs.length > 1 ? '<button type="button" id="tb-sw-close-others" class="text-[10px] text-rose-500 hover:underline font-semibold normal-case">Tutup Lainnya</button>' : ''}
                </div>
                <div class="max-h-64 overflow-y-auto space-y-0.5">
                    ${nav.openedWindowsTabs.map((t) => {
                        const isActive = cur === t.url;
                        return `
                            <div class="flex items-center gap-1 rounded-lg px-2 py-1.5 ${isActive ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-bold' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                                <a href="${escapeHtml(t.url)}" data-sw-url="${escapeHtml(t.url)}" class="flex-1 min-w-0 flex items-center gap-2 truncate">
                                    <i class="${escapeHtml(t.icon || 'ri-window-line')} text-sm shrink-0"></i>
                                    <span class="truncate">${escapeHtml(t.nama)}</span>
                                </a>
                                ${t.url !== '#/dashboard' ? `<button type="button" data-sw-close="${escapeHtml(t.url)}" class="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-400 hover:text-rose-600" title="Tutup Tab"><i class="ri-close-line text-xs"></i></button>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            document.body.appendChild(menu);
            positionFloating(menu, btn, { width: 256 });

            menu.querySelectorAll('[data-sw-url]').forEach((a) => {
                a.addEventListener('click', () => _closePowerMenus());
            });
            menu.querySelectorAll('[data-sw-close]').forEach((cb) => {
                cb.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    nav.closeWindowsTab(cb.dataset.swClose, ev);
                    _closePowerMenus();
                });
            });
            menu.querySelector('#tb-sw-close-others')?.addEventListener('click', () => {
                const toClose = nav.openedWindowsTabs.filter((t) => t.url !== cur && t.url !== '#/dashboard').map((t) => t.url);
                toClose.forEach((u) => nav.closeWindowsTab(u));
                _closePowerMenus();
            });
        });
        tabsEl.parentElement.insertBefore(btn, tabsEl.nextSibling);
    }

    const syncOverflow = () => {
        const isOverflow = tabsEl.scrollWidth > tabsEl.clientWidth + 4;
        btn.classList.toggle('hidden', !isOverflow);
    };
    requestAnimationFrame(syncOverflow);
    if (!btn.dataset.resizeBound) {
        btn.dataset.resizeBound = '1';
        window.addEventListener('resize', syncOverflow);
    }
}

// 2. Tombol Buat Cepat (+ ikon polos)
export function ensureTaskbarQuickCreate() {
    const startBtn = document.getElementById('taskbar-start-btn');
    if (!startBtn || !startBtn.parentElement) return;
    if (document.getElementById('taskbar-quick-create-btn')) return;

    const qcBtn = document.createElement('button');
    qcBtn.type = 'button';
    qcBtn.id = 'taskbar-quick-create-btn';
    qcBtn.className = 'w-8 h-8 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition';
    qcBtn.title = 'Buat Transaksi Baru Cepat';
    qcBtn.setAttribute('aria-label', 'Buat transaksi baru cepat');
    qcBtn.innerHTML = '<i class="ri-add-line text-lg"></i>';
    qcBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const existing = document.getElementById('taskbar-quick-create-menu');
        _closePowerMenus();
        if (existing) return;

        const menu = document.createElement('div');
        menu.id = 'taskbar-quick-create-menu';
        menu.className = 'core-popover fixed z-[140] w-56 p-1.5 text-xs';
        menu.innerHTML = `
            <div class="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1">Buat Baru Cepat</div>
            ${QUICK_CREATE_ITEMS.map((item, idx) => `
                <button type="button" data-qc-idx="${idx}" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition">
                    <i class="${escapeHtml(item.icon)} ${escapeHtml(item.color)} text-sm"></i>
                    <span class="truncate">${escapeHtml(item.label)}</span>
                </button>
            `).join('')}
        `;
        document.body.appendChild(menu);
        positionFloating(menu, qcBtn, { width: 224 });

        menu.querySelectorAll('[data-qc-idx]').forEach((b) => {
            b.addEventListener('click', () => {
                const item = QUICK_CREATE_ITEMS[Number(b.dataset.qcIdx)];
                _closePowerMenus();
                if (!item) return;
                if (window.location.hash.split('?')[0] !== item.hash) {
                    window.location.hash = item.hash;
                }
                _triggerQuickNewButton(item.btnIds);
            });
        });
    });

    startBtn.parentElement.insertBefore(qcBtn, startBtn.nextSibling);
}

// 4. Indikator Status Koneksi & Sistem di System Tray
export function ensureTaskbarTrayStatus() {
    const bellEl = document.getElementById('taskbar-tray-bell');
    const clockEl = document.getElementById('taskbar-clock');
    const anchor = bellEl || clockEl;
    if (!anchor || !anchor.parentElement) return;

    let statusBtn = document.getElementById('taskbar-tray-status');
    if (!statusBtn) {
        statusBtn = document.createElement('a');
        statusBtn.id = 'taskbar-tray-status';
        statusBtn.href = '#/ops-monitor';
        statusBtn.className = 'hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition';
        statusBtn.innerHTML = '<span id="taskbar-tray-status-dot" class="w-2 h-2 rounded-full bg-emerald-500"></span>';
        anchor.parentElement.insertBefore(statusBtn, anchor);
    }

    const syncStatus = () => {
        const dot = document.getElementById('taskbar-tray-status-dot');
        const online = navigator.onLine !== false;
        if (dot) {
            dot.className = `w-2 h-2 rounded-full ${online ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`;
        }
        statusBtn.title = online
            ? 'Sistem Online — Klik untuk Monitor Operasional'
            : 'Koneksi Offline (Mode PWA) — Klik untuk cek status';
    };

    syncStatus();
    if (!statusBtn.dataset.netBound) {
        statusBtn.dataset.netBound = '1';
        window.addEventListener('online', syncStatus);
        window.addEventListener('offline', syncStatus);
    }
}

// 5. Scroll Memory per Tab Taskbar
function _saveCurrentScroll() {
    const main = document.getElementById('app-content');
    const y = main && main.scrollTop > 0 ? main.scrollTop : window.scrollY;
    _scrollMemory.set(_lastKnownHash, y);
}

function _restoreTabScroll(targetHash) {
    const base = String(targetHash || '#/dashboard').split('?')[0];
    const savedY = _scrollMemory.get(base) || 0;
    if (savedY <= 0) return;
    setTimeout(() => {
        requestAnimationFrame(() => {
            window.scrollTo({ top: savedY, behavior: 'auto' });
        });
    }, 180);
}

export function bindTaskbarPowerFeatures(nav) {
    ensureTaskbarQuickCreate();
    ensureTaskbarTrayStatus();
    ensureTabSwitcherButton(nav);

    if (_powerBound) return;
    _powerBound = true;

    window.addEventListener('scroll', () => {
        _scrollMemory.set(_lastKnownHash, window.scrollY);
    }, { passive: true });

    window.addEventListener('hashchange', () => {
        _saveCurrentScroll();
        const nextHash = (window.location.hash || '#/dashboard').split('?')[0];
        _lastKnownHash = nextHash;
        _restoreTabScroll(nextHash);
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#taskbar-tab-switcher-menu, #taskbar-tab-switcher-btn, #taskbar-quick-create-menu, #taskbar-quick-create-btn')) {
            _closePowerMenus();
        }
    });
}
