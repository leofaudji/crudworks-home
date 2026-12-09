// assets/js/core/windows-taskbar-extras.js
// Pin/Unpin Start Menu, Tab Context Menu + Middle-Click, Start Menu Keyboard Nav,
// System Tray Notification Sync & Mini-Calendar Popover.
import { escapeHtml, toast } from './utils.js';
import { positionFloating } from './floating.js';
import { bindTaskbarPowerFeatures } from './windows-taskbar-power.js';

const PINNED_STORAGE_KEY = 'app_start_pinned_urls';
const CLOSED_TABS_KEY = 'app_closed_tabs';
const WORKSPACES_KEY = 'app_taskbar_workspaces';
const AUTOHIDE_KEY = 'app_taskbar_autohide';
const DEFAULT_PINNED_URLS = ['#/dashboard', '#/invoices', '#/clients', '#/projects', '#/quotations'];

export function getClosedTabs() {
    try {
        const list = JSON.parse(sessionStorage.getItem(CLOSED_TABS_KEY) || '[]');
        return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
}

export function pushClosedTab(tab) {
    if (!tab || !tab.url || tab.url === '#/dashboard') return;
    const list = getClosedTabs().filter((t) => t.url !== tab.url);
    list.push({ url: tab.url, nama: tab.nama || 'Tab', icon: tab.icon || 'ri-window-line' });
    if (list.length > 10) list.shift();
    try { sessionStorage.setItem(CLOSED_TABS_KEY, JSON.stringify(list)); } catch (_) {}
}

export function reopenClosedTab(nav) {
    const list = getClosedTabs();
    const tab = list.pop();
    if (!tab) return;
    try { sessionStorage.setItem(CLOSED_TABS_KEY, JSON.stringify(list)); } catch (_) {}
    nav?._initOpenedWindowsTabs?.();
    if (!nav.openedWindowsTabs.some((t) => t.url === tab.url)) {
        nav.openedWindowsTabs.push(tab);
        try { sessionStorage.setItem('app_opened_tabs', JSON.stringify(nav.openedWindowsTabs)); } catch (_) {}
    }
    window.location.hash = tab.url;
    nav?.renderWindowsTaskbar?.();
}

export function getWorkspaces() {
    try {
        const list = JSON.parse(localStorage.getItem(WORKSPACES_KEY) || '[]');
        return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
}

async function _saveCurrentWorkspace(nav) {
    const tabs = (nav?.openedWindowsTabs || []).filter((t) => t.url);
    if (tabs.length < 2) {
        toast('Buka minimal 2 tab untuk menyimpan Workspace', 'warning', 1800);
        return;
    }
    let name = '';
    if (typeof window.Swal?.fire === 'function') {
        const res = await window.Swal.fire({
            title: 'Simpan Workspace Tab',
            input: 'text',
            inputLabel: `${tabs.length} tab akan disimpan sebagai preset`,
            inputPlaceholder: 'Mis. Closing Bulanan, Operasional Harian',
            showCancelButton: true,
            confirmButtonText: 'Simpan',
            cancelButtonText: 'Batal',
            inputValidator: (v) => (!v || !v.trim() ? 'Nama workspace wajib diisi' : null)
        });
        if (!res.isConfirmed) return;
        name = String(res.value || '').trim().slice(0, 32);
    } else {
        name = `Workspace ${getWorkspaces().length + 1}`;
    }
    const list = getWorkspaces();
    if (list.length >= 6) list.shift();
    list.push({ id: Date.now(), name, tabs });
    try { localStorage.setItem(WORKSPACES_KEY, JSON.stringify(list)); } catch (_) {}
    toast(`Workspace "${name}" tersimpan`, 'success', 1600);
}

function _applyWorkspace(nav, id) {
    const ws = getWorkspaces().find((w) => String(w.id) === String(id));
    if (!ws || !Array.isArray(ws.tabs) || ws.tabs.length === 0) return;
    nav.openedWindowsTabs = ws.tabs.slice(0, 8);
    if (!nav.openedWindowsTabs.some((t) => t.url === '#/dashboard')) {
        nav.openedWindowsTabs.unshift({ url: '#/dashboard', nama: 'Dashboard', icon: 'ri-dashboard-line' });
    }
    try { sessionStorage.setItem('app_opened_tabs', JSON.stringify(nav.openedWindowsTabs)); } catch (_) {}
    const target = nav.openedWindowsTabs.find((t) => t.url !== '#/dashboard') || nav.openedWindowsTabs[0];
    if (target) window.location.hash = target.url;
    nav?.renderWindowsTaskbar?.();
    toast(`Workspace "${ws.name}" dibuka`, 'success', 1500);
}

function _deleteWorkspace(id) {
    const list = getWorkspaces().filter((w) => String(w.id) !== String(id));
    try { localStorage.setItem(WORKSPACES_KEY, JSON.stringify(list)); } catch (_) {}
    toast('Workspace dihapus', 'info', 1300);
}

export function initTaskbarAutoHide() {
    const enabled = localStorage.getItem(AUTOHIDE_KEY) === '1';
    document.body.classList.toggle('taskbar-autohide', enabled);
}

export function toggleTaskbarAutoHide() {
    const next = !document.body.classList.contains('taskbar-autohide');
    document.body.classList.toggle('taskbar-autohide', next);
    try { localStorage.setItem(AUTOHIDE_KEY, next ? '1' : '0'); } catch (_) {}
    toast(next ? 'Auto-Hide Taskbar aktif' : 'Taskbar selalu tampil', 'info', 1500);
}

let _extrasBound = false;
let _calCursor = null;

export function getStartPinnedUrls(flatMenuItems = []) {
    const validSet = new Set((flatMenuItems || []).map((m) => m.url).filter(Boolean));
    try {
        const raw = localStorage.getItem(PINNED_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const filtered = parsed.filter((u) => validSet.has(u));
                if (filtered.length > 0 || parsed.length === 0) return filtered;
            }
        }
    } catch (_) {}
    return DEFAULT_PINNED_URLS.filter((u) => validSet.has(u)).slice(0, 6);
}

export function isStartPinned(url, flatMenuItems = []) {
    return getStartPinnedUrls(flatMenuItems).includes(url);
}

export function toggleStartMenuPin(nav, url, event = null) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (!url) return;
    const current = getStartPinnedUrls(nav?._flatMenuItems || []);
    const exists = current.includes(url);
    let next;
    if (exists) {
        next = current.filter((u) => u !== url);
        toast('Dilepas dari Start Menu', 'info', 1400);
    } else {
        if (current.length >= 8) {
            toast('Maksimal 8 menu disematkan', 'warning', 1800);
            return;
        }
        next = [...current, url];
        toast('Disematkan ke Start Menu', 'success', 1400);
    }
    try { localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
    const si = document.getElementById('start-menu-search');
    nav?.renderWindowsStartMenu?.(si ? si.value : '');
}

export function closeTaskbarTabContextMenu() {
    document.getElementById('taskbar-tab-ctx-menu')?.remove();
}

export function closeTaskbarCalendar() {
    document.getElementById('taskbar-calendar-popover')?.classList.add('hidden');
}

function _positionFloatingAboveOrBelow(el, anchorEl, widthPx = 240) {
    const rect = anchorEl.getBoundingClientRect();
    const isBottomBar = rect.top > window.innerHeight / 2;
    el.style.top = isBottomBar ? 'auto' : `${Math.round(rect.bottom + 8)}px`;
    el.style.bottom = isBottomBar ? `${Math.max(10, Math.round(window.innerHeight - rect.top + 8))}px` : 'auto';
    if (rect.left + widthPx > window.innerWidth - 12) {
        el.style.left = 'auto';
        el.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
    } else {
        el.style.left = `${Math.max(12, Math.round(rect.left))}px`;
        el.style.right = 'auto';
    }
}

function _openTabContextMenu(nav, tabEl, url) {
    closeTaskbarTabContextMenu();
    closeTaskbarCalendar();
    nav?.toggleStartMenu?.(false);

    const isDash = url === '#/dashboard';
    const pinned = isStartPinned(url, nav?._flatMenuItems || []);
    const totalClosable = (nav?.openedWindowsTabs || []).filter((t) => t.url !== '#/dashboard').length;
    const closedTabs = getClosedTabs();
    const lastClosed = closedTabs[closedTabs.length - 1];
    const workspaces = getWorkspaces();
    const isAutoHide = document.body.classList.contains('taskbar-autohide');

    const menu = document.createElement('div');
    menu.id = 'taskbar-tab-ctx-menu';
    menu.className = 'core-popover fixed z-[130] w-60 p-1.5 text-xs';
    menu.innerHTML = `
        <button type="button" data-ctx="open" class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition">
            <i class="ri-external-link-line text-slate-400"></i><span>Buka Halaman</span>
        </button>
        <button type="button" data-ctx="pin" class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition">
            <i class="${pinned ? 'ri-unpin-line text-amber-500' : 'ri-pushpin-line text-primary-600'}"></i>
            <span>${pinned ? 'Lepas dari Start Menu' : 'Sematkan ke Start Menu'}</span>
        </button>
        <button type="button" data-ctx="reopen" ${!lastClosed ? 'disabled' : ''} class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition ${!lastClosed ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            <i class="ri-arrow-go-back-line text-slate-400"></i>
            <span class="truncate flex-1">Buka Tab Terakhir${lastClosed ? ` (${escapeHtml(lastClosed.nama)})` : ''}</span>
        </button>
        <div class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
        <button type="button" data-ctx="save-ws" class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition">
            <i class="ri-folder-add-line text-primary-600"></i><span>Simpan Susunan Tab</span>
        </button>
        ${workspaces.length ? `
            <div class="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Workspace Tersimpan</div>
            ${workspaces.map((ws) => `
                <div class="flex items-center gap-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 pr-1">
                    <button type="button" data-ctx="load-ws" data-ws-id="${ws.id}" class="flex-1 flex items-center gap-2 px-2.5 py-1.5 text-left text-slate-700 dark:text-slate-200 truncate">
                        <i class="ri-stack-line text-slate-400"></i><span class="truncate">${escapeHtml(ws.name)}</span>
                    </button>
                    <button type="button" data-ctx="del-ws" data-ws-id="${ws.id}" class="p-1 text-slate-400 hover:text-rose-500 rounded" title="Hapus workspace"><i class="ri-close-line"></i></button>
                </div>
            `).join('')}
        ` : ''}
        <button type="button" data-ctx="autohide" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition">
            <span class="flex items-center gap-2"><i class="ri-eye-off-line text-slate-400"></i><span>Auto-Hide Taskbar</span></span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${isAutoHide ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}">${isAutoHide ? 'ON' : 'OFF'}</span>
        </button>
        <div class="my-1 border-t border-slate-100 dark:border-slate-800"></div>
        <button type="button" data-ctx="close" ${isDash ? 'disabled' : ''} class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition ${isDash ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'}">
            <i class="ri-close-line"></i><span>Tutup Tab Ini</span>
        </button>
        <button type="button" data-ctx="close-others" ${totalClosable <= (isDash ? 0 : 1) ? 'disabled' : ''} class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition ${totalClosable <= (isDash ? 0 : 1) ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            <i class="ri-close-circle-line text-slate-400"></i><span>Tutup Tab Lainnya</span>
        </button>
        <button type="button" data-ctx="close-all" ${totalClosable === 0 ? 'disabled' : ''} class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition ${totalClosable === 0 ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            <i class="ri-delete-bin-6-line text-slate-400"></i><span>Tutup Semua Tab</span>
        </button>
    `;
    document.body.appendChild(menu);
    positionFloating(menu, tabEl, { width: 240 });

    menu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ctx]');
        if (!btn || btn.disabled) return;
        const act = btn.dataset.ctx;
        const wsId = btn.dataset.wsId;
        closeTaskbarTabContextMenu();
        if (act === 'open') {
            window.location.hash = url;
        } else if (act === 'pin') {
            toggleStartMenuPin(nav, url);
        } else if (act === 'reopen') {
            reopenClosedTab(nav);
        } else if (act === 'save-ws') {
            _saveCurrentWorkspace(nav);
        } else if (act === 'load-ws') {
            _applyWorkspace(nav, wsId);
        } else if (act === 'del-ws') {
            _deleteWorkspace(wsId);
        } else if (act === 'autohide') {
            toggleTaskbarAutoHide();
        } else if (act === 'close') {
            nav.closeWindowsTab(url);
        } else if (act === 'close-others') {
            (nav.openedWindowsTabs || []).filter((t) => t.url !== '#/dashboard' && t.url !== url).forEach(pushClosedTab);
            nav.openedWindowsTabs = (nav.openedWindowsTabs || []).filter((t) => t.url === '#/dashboard' || t.url === url);
            try { sessionStorage.setItem('app_opened_tabs', JSON.stringify(nav.openedWindowsTabs)); } catch (_) {}
            window.location.hash = url;
            nav.renderWindowsTaskbar();
        } else if (act === 'close-all') {
            (nav.openedWindowsTabs || []).filter((t) => t.url !== '#/dashboard').forEach(pushClosedTab);
            nav.openedWindowsTabs = (nav.openedWindowsTabs || []).filter((t) => t.url === '#/dashboard');
            try { sessionStorage.setItem('app_opened_tabs', JSON.stringify(nav.openedWindowsTabs)); } catch (_) {}
            window.location.hash = '#/dashboard';
            nav.renderWindowsTaskbar();
        }
    });
}

function _renderMiniCalendarPopover() {
    let pop = document.getElementById('taskbar-calendar-popover');
    if (!pop) {
        pop = document.createElement('div');
        pop.id = 'taskbar-calendar-popover';
        pop.className = 'core-popover hidden fixed z-[125] w-72 p-3.5 text-xs';
        document.body.appendChild(pop);
    }
    const now = new Date();
    if (!_calCursor) _calCursor = new Date(now.getFullYear(), now.getMonth(), 1);
    const year = _calCursor.getFullYear();
    const month = _calCursor.getMonth();
    const monthLabel = _calCursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const todayLabel = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const offset = (firstDay + 6) % 7; // Senin = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = offset - 1; i >= 0; i--) {
        cells.push({ day: prevMonthDays - i, muted: true, today: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
        cells.push({ day: d, muted: false, today: isToday });
    }
    while (cells.length % 7 !== 0) {
        cells.push({ day: cells.length - offset - daysInMonth + 1, muted: true, today: false });
    }

    pop.innerHTML = `
        <div class="pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
                <div class="text-[11px] font-bold text-slate-900 dark:text-white capitalize">${escapeHtml(todayLabel)}</div>
                <div class="text-[10px] text-slate-400">Kalender Operasional</div>
            </div>
            <button type="button" data-cal-nav="today" class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-700 transition">Hari Ini</button>
        </div>
        <div class="flex items-center justify-between mb-2">
            <span class="font-bold text-slate-800 dark:text-slate-100 capitalize">${escapeHtml(monthLabel)}</span>
            <div class="flex items-center gap-1">
                <button type="button" data-cal-nav="prev" class="w-6 h-6 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 flex items-center justify-center" title="Bulan sebelumnya"><i class="ri-arrow-left-s-line"></i></button>
                <button type="button" data-cal-nav="next" class="w-6 h-6 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 flex items-center justify-center" title="Bulan berikutnya"><i class="ri-arrow-right-s-line"></i></button>
            </div>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1">
            <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center">
            ${cells.map((c) => `
                <div class="h-7 flex items-center justify-center rounded-lg font-mono text-[11px] ${
                    c.today
                        ? 'bg-primary-600 text-white font-bold shadow-xs'
                        : c.muted
                            ? 'text-slate-300 dark:text-slate-600'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }">${c.day}</div>
            `).join('')}
        </div>
    `;
    pop.querySelectorAll('[data-cal-nav]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const dir = btn.dataset.calNav;
            if (dir === 'prev') _calCursor = new Date(year, month - 1, 1);
            else if (dir === 'next') _calCursor = new Date(year, month + 1, 1);
            else _calCursor = new Date(now.getFullYear(), now.getMonth(), 1);
            _renderMiniCalendarPopover();
        });
    });
    return pop;
}

export function ensureTaskbarTrayBell() {
    const clockEl = document.getElementById('taskbar-clock');
    if (!clockEl || !clockEl.parentElement) return;
    if (!document.getElementById('taskbar-tray-bell')) {
        const bellBtn = document.createElement('button');
        bellBtn.type = 'button';
        bellBtn.id = 'taskbar-tray-bell';
        bellBtn.className = 'relative overflow-visible p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition inline-flex items-center justify-center';
        bellBtn.title = 'Notifikasi & Pengingat';
        bellBtn.setAttribute('aria-label', 'Notifikasi dan Pengingat');
        bellBtn.innerHTML = `
            <i class="ri-notification-3-line text-base"></i>
            <span id="taskbar-tray-bell-badge" class="hidden absolute top-0 right-0 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold items-center justify-center leading-none">0</span>
        `;
        bellBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeTaskbarCalendar();
            closeTaskbarTabContextMenu();
            if (typeof window.App?.toggleNotifications === 'function') {
                window.App.toggleNotifications(e);
            }
        });
        clockEl.parentElement.insertBefore(bellBtn, clockEl);
    }
    syncTaskbarTrayBadge();
}

export function syncTaskbarTrayBadge() {
    const src = document.getElementById('topbar-notif-badge');
    const dst = document.getElementById('taskbar-tray-bell-badge');
    if (!src || !dst) return;
    const isHidden = src.classList.contains('hidden') || src.style.display === 'none' || !src.textContent.trim() || src.textContent.trim() === '0';
    if (isHidden) {
        dst.classList.add('hidden');
        dst.classList.remove('inline-flex');
    } else {
        dst.textContent = src.textContent;
        dst.classList.remove('hidden');
        dst.classList.add('inline-flex');
    }
}

function _moveStartMenuKbFocus(delta) {
    const sm = document.getElementById('windows-start-menu');
    if (!sm || sm.classList.contains('hidden')) return false;
    const items = Array.from(sm.querySelectorAll('#start-menu-items a.start-menu-item, #start-menu-items a.start-menu-subitem'))
        .filter((el) => el.offsetParent !== null);
    if (items.length === 0) return false;
    const curIdx = items.findIndex((el) => el.classList.contains('is-kb-focus'));
    items.forEach((el) => el.classList.remove('is-kb-focus'));
    let nextIdx = curIdx === -1 ? (delta > 0 ? 0 : items.length - 1) : (curIdx + delta + items.length) % items.length;
    const target = items[nextIdx];
    target.classList.add('is-kb-focus');
    target.scrollIntoView({ block: 'nearest' });
    return true;
}

export function bindTaskbarExtras(nav) {
    initTaskbarAutoHide();
    ensureTaskbarTrayBell();
    bindTaskbarPowerFeatures(nav);
    if (_extrasBound) return;
    _extrasBound = true;

    const tabsEl = document.getElementById('taskbar-pinned-apps');
    if (tabsEl) {
        tabsEl.addEventListener('auxclick', (e) => {
            if (e.button !== 1) return;
            const tab = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (!tab) return;
            e.preventDefault();
            nav.closeWindowsTab(tab.dataset.tabUrl, e);
        });
        tabsEl.addEventListener('contextmenu', (e) => {
            const tab = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (!tab) return;
            e.preventDefault();
            e.stopPropagation();
            _openTabContextMenu(nav, tab, tab.dataset.tabUrl);
        });

        let dragSrcUrl = null;
        const clearDropClasses = () => {
            tabsEl.querySelectorAll('.taskbar-app-tab').forEach((el) => {
                el.classList.remove('is-dragging', 'is-drop-left', 'is-drop-right');
            });
        };
        tabsEl.addEventListener('dragstart', (e) => {
            const tab = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (!tab) return;
            dragSrcUrl = tab.dataset.tabUrl;
            tab.classList.add('is-dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', dragSrcUrl);
            }
        });
        tabsEl.addEventListener('dragover', (e) => {
            if (!dragSrcUrl) return;
            const target = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (!target || target.dataset.tabUrl === dragSrcUrl) return;
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
            const rect = target.getBoundingClientRect();
            const isRight = (e.clientX - rect.left) > (rect.width / 2);
            tabsEl.querySelectorAll('.taskbar-app-tab').forEach((el) => {
                el.classList.remove('is-drop-left', 'is-drop-right');
            });
            target.classList.add(isRight ? 'is-drop-right' : 'is-drop-left');
        });
        tabsEl.addEventListener('dragleave', (e) => {
            const target = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (target && !target.contains(e.relatedTarget)) {
                target.classList.remove('is-drop-left', 'is-drop-right');
            }
        });
        tabsEl.addEventListener('drop', (e) => {
            const target = e.target.closest('.taskbar-app-tab[data-tab-url]');
            if (!dragSrcUrl || !target || target.dataset.tabUrl === dragSrcUrl) {
                clearDropClasses();
                dragSrcUrl = null;
                return;
            }
            e.preventDefault();
            const rect = target.getBoundingClientRect();
            const insertAfter = (e.clientX - rect.left) > (rect.width / 2);
            const list = nav.openedWindowsTabs || [];
            const fromIdx = list.findIndex((t) => t.url === dragSrcUrl);
            const toIdx = list.findIndex((t) => t.url === target.dataset.tabUrl);
            if (fromIdx !== -1 && toIdx !== -1) {
                const [moved] = list.splice(fromIdx, 1);
                const newToIdx = list.findIndex((t) => t.url === target.dataset.tabUrl);
                list.splice(insertAfter ? newToIdx + 1 : newToIdx, 0, moved);
                nav.openedWindowsTabs = list;
                try { sessionStorage.setItem('app_opened_tabs', JSON.stringify(list)); } catch (_) {}
                nav.renderWindowsTaskbar();
            }
            clearDropClasses();
            dragSrcUrl = null;
        });
        tabsEl.addEventListener('dragend', () => {
            clearDropClasses();
            dragSrcUrl = null;
        });
    }

    const clockEl = document.getElementById('taskbar-clock');
    if (clockEl) {
        clockEl.classList.add('cursor-pointer');
        clockEl.title = 'Klik untuk kalender ringkas';
        clockEl.addEventListener('click', (e) => {
            e.stopPropagation();
            closeTaskbarTabContextMenu();
            nav?.toggleStartMenu?.(false);
            const pop = _renderMiniCalendarPopover();
            const willOpen = pop.classList.contains('hidden');
            pop.classList.toggle('hidden', !willOpen);
            if (willOpen) positionFloating(pop, clockEl, { width: 288, align: 'right' });
        });
    }

    const sm = document.getElementById('windows-start-menu');
    if (sm) {
        sm.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                if (_moveStartMenuKbFocus(1)) e.preventDefault();
            } else if (e.key === 'ArrowUp') {
                if (_moveStartMenuKbFocus(-1)) e.preventDefault();
            } else if (e.key === 'Enter') {
                const activeEl = sm.querySelector('#start-menu-items a.is-kb-focus')
                    || sm.querySelector('#start-menu-items a.start-menu-item, #start-menu-items a.start-menu-subitem');
                if (activeEl && document.activeElement?.id === 'start-menu-search') {
                    e.preventDefault();
                    activeEl.click();
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                nav?.toggleStartMenu?.(false);
            }
        });
    }

    const srcBadge = document.getElementById('topbar-notif-badge');
    if (srcBadge && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => syncTaskbarTrayBadge())
            .observe(srcBadge, { attributes: true, childList: true, characterData: true, subtree: true });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#taskbar-tab-ctx-menu')) closeTaskbarTabContextMenu();
        if (!e.target.closest('#taskbar-calendar-popover') && !e.target.closest('#taskbar-clock')) closeTaskbarCalendar();
    });
}
