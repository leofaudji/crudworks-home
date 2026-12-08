// assets/js/core/url-filters.js — Unified Shareable & Back-Friendly URL Hash Filter Sync

export function getHashParams() {
    const raw = window.location.hash || '';
    const qIdx = raw.indexOf('?');
    if (qIdx === -1) return {};
    const search = new URLSearchParams(raw.slice(qIdx + 1));
    const out = {};
    search.forEach((v, k) => {
        if (v !== '') out[k] = v;
    });
    return out;
}

export function syncHashParams(params = {}) {
    const raw = window.location.hash || '#/dashboard';
    const baseHash = raw.split('?')[0] || '#/dashboard';
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
        if (v === undefined || v === null || v === '' || (k === 'page' && Number(v) <= 1)) return;
        search.set(k, String(v));
    });
    const qs = search.toString();
    const nextHash = qs ? `${baseHash}?${qs}` : baseHash;
    if (window.location.hash !== nextHash) {
        try {
            window.history.replaceState(null, '', nextHash);
        } catch (_) {
            // Fallback jika replaceState dibatasi
        }
    }
}

export function restoreStateFromUrl(state, controlMap = {}, defaults = {}) {
    const params = getHashParams();
    Object.entries(controlMap).forEach(([paramKey, cfg]) => {
        const stateKey = typeof cfg === 'string' ? paramKey : (cfg.stateKey || paramKey);
        const elId = typeof cfg === 'string' ? cfg : cfg.elId;
        const val = params[paramKey];
        if (val !== undefined) {
            state[stateKey] = val;
            const el = elId ? document.getElementById(elId) : null;
            if (el) el.value = val;
        } else if (defaults[stateKey] !== undefined) {
            state[stateKey] = defaults[stateKey];
        }
    });
    if (params.page && Number(params.page) > 1) {
        state.page = Math.max(1, parseInt(params.page, 10) || 1);
    }
    return params;
}
