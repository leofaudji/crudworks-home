// assets/js/core/floating.js — Unified Floating Popover Positioning Helper

export function positionFloating(el, anchorEl, { width = 240, align = 'left', gap = 8 } = {}) {
    if (!el || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const hasBottomBar = document.body.classList.contains('layout-bottom')
        && !document.body.classList.contains('taskbar-autohide');
    const safeBottom = hasBottomBar ? 64 : 12;
    const popH = el.offsetHeight || 220;
    const spaceBelow = window.innerHeight - rect.bottom - safeBottom;
    const spaceAbove = rect.top - 12;
    const placeAbove = (rect.top > window.innerHeight / 2) || (spaceBelow < Math.min(popH, 180) && spaceAbove > spaceBelow);

    if (placeAbove) {
        el.style.top = 'auto';
        el.style.bottom = `${Math.max(safeBottom, Math.round(window.innerHeight - rect.top + gap))}px`;
    } else {
        el.style.top = `${Math.max(12, Math.round(rect.bottom + gap))}px`;
        el.style.bottom = 'auto';
    }

    const actualW = el.offsetWidth || width;
    if (align === 'right' || rect.left + actualW > window.innerWidth - 12) {
        el.style.left = 'auto';
        el.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
    } else {
        el.style.left = `${Math.max(12, Math.round(rect.left))}px`;
        el.style.right = 'auto';
    }
}
