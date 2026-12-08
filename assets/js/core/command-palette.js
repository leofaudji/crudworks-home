// assets/js/core/command-palette.js — Pencarian & Aksi Cepat Global (Ctrl+K)
const getApp = () => window.App;

let _overlay = null;
let _items = [];
let _filtered = [];
let _activeIdx = 0;

function flattenMenus(menus = [], group = '') {
    const out = [];
    for (const m of menus) {
        if (m.children && m.children.length) {
            out.push(...flattenMenus(m.children, m.nama || group));
        } else if (m.url) {
            out.push({
                kind: 'menu',
                label: m.nama,
                meta: group || 'Menu',
                icon: m.icon || 'ri-arrow-right-line',
                run: () => { window.location.hash = m.url; }
            });
        }
    }
    return out;
}

function buildItems() {
    const App = getApp();
    const menuItems = flattenMenus(App?.menus || []);
    const actions = [
        { kind: 'action', label: 'Toggle Mode Privasi Nominal', meta: 'Aksi Cepat', icon: 'ri-eye-off-line', run: () => App?.togglePrivacyMode?.() },
        { kind: 'action', label: 'Ganti Mode Terang / Gelap', meta: 'Tampilan', icon: 'ri-contrast-2-line', run: () => App?.toggleDarkMode?.() },
        { kind: 'action', label: 'Muat Ulang Halaman Aktif', meta: 'Navigasi', icon: 'ri-refresh-line', run: () => App?.refreshRoute?.() }
    ];
    return [...actions, ...menuItems];
}

function ensureOverlay() {
    if (_overlay && document.body.contains(_overlay)) return _overlay;
    _overlay = document.createElement('div');
    _overlay.id = 'cw-command-palette';
    _overlay.className = 'hidden fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4';
    _overlay.innerHTML = `
        <div class="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div class="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <i class="ri-search-line text-slate-400 text-base"></i>
                <input type="text" id="cw-cp-input" placeholder="Ketik nama menu atau aksi cepat..." autocomplete="off"
                    class="flex-1 bg-transparent text-sm text-slate-900 dark:text-white outline-none placeholder:text-slate-400">
                <kbd class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500">ESC</kbd>
            </div>
            <div id="cw-cp-list" class="max-h-80 overflow-y-auto p-2 space-y-0.5"></div>
        </div>
    `;
    _overlay.addEventListener('mousedown', (e) => {
        if (e.target === _overlay) closeCommandPalette();
    });
    document.body.appendChild(_overlay);

    const input = _overlay.querySelector('#cw-cp-input');
    input.addEventListener('input', () => {
        filterItems(input.value);
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            _activeIdx = Math.min(_filtered.length - 1, _activeIdx + 1);
            renderList();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            _activeIdx = Math.max(0, _activeIdx - 1);
            renderList();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const chosen = _filtered[_activeIdx];
            if (chosen) {
                closeCommandPalette();
                chosen.run();
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeCommandPalette();
        }
    });

    return _overlay;
}

function filterItems(query) {
    const q = String(query || '').trim().toLowerCase();
    _filtered = q
        ? _items.filter((it) => `${it.label} ${it.meta}`.toLowerCase().includes(q))
        : _items.slice(0, 12);
    _activeIdx = 0;
    renderList();
}

function renderList() {
    const App = getApp();
    const listEl = _overlay?.querySelector('#cw-cp-list');
    if (!listEl) return;
    if (!_filtered.length) {
        listEl.innerHTML = '<div class="py-8 text-center text-xs text-slate-400">Tidak ada menu atau aksi yang cocok.</div>';
        return;
    }
    listEl.innerHTML = _filtered.slice(0, 15).map((it, idx) => `
        <button type="button" data-cp-idx="${idx}" class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-xs transition ${idx === _activeIdx ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'}">
            <span class="flex items-center gap-2.5 min-w-0">
                <i class="${App.escapeHtml(it.icon)} text-sm shrink-0"></i>
                <span class="font-semibold truncate">${App.escapeHtml(it.label)}</span>
            </span>
            <span class="text-[10px] font-mono text-slate-400 shrink-0">${App.escapeHtml(it.meta)}</span>
        </button>
    `).join('');

    listEl.querySelectorAll('[data-cp-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const chosen = _filtered[Number(btn.dataset.cpIdx)];
            if (chosen) {
                closeCommandPalette();
                chosen.run();
            }
        });
    });
}

export function openCommandPalette() {
    const el = ensureOverlay();
    _items = buildItems();
    const input = el.querySelector('#cw-cp-input');
    input.value = '';
    filterItems('');
    el.classList.remove('hidden');
    setTimeout(() => input.focus(), 10);
}

export function closeCommandPalette() {
    _overlay?.classList.add('hidden');
}

export function initCommandPalette() {
    // Shortcut Ctrl+K dikelola terpusat oleh app.js agar tidak memicu popup ganda
}
