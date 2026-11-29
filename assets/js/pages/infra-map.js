// ============================================
// PETA DAMPAK INFRASTRUKTUR & KLIEN (#/infra-map)
// ============================================
let infraData = { assets: [], domains: [], projects: [] };
let selectedAssetId = null;
let searchQuery = '';

export async function init(container) {
    container.innerHTML = `
        <div class="space-y-5 pb-24 animate-fadeIn">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Peta Dampak Infrastruktur &amp; Klien</h1>
                    <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Analisis ketergantungan (*blast-radius*): lihat proyek, domain SLA, dan klien yang terdampak bila suatu server/layanan bermasalah.</p>
                </div>
                <div class="flex items-center gap-2">
                    <div class="relative w-full sm:w-64">
                        <i class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="infra-search" placeholder="Cari server, IP, domain, klien..."
                            class="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500">
                    </div>
                    <button type="button" id="infra-refresh-btn" class="px-3.5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shrink-0">
                        <i class="ri-refresh-line mr-1"></i>Segarkan
                    </button>
                </div>
            </div>

            <div id="infra-kpi-grid" class="grid grid-cols-2 lg:grid-cols-4 gap-3.5"></div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <!-- Left: Server / Cloud Nodes -->
                <div class="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[68vh]">
                    <div class="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Node Infrastruktur &amp; Cloud</span>
                        <span id="infra-asset-count" class="text-[11px] font-mono font-bold text-slate-400">0</span>
                    </div>
                    <div id="infra-asset-list" class="p-3 space-y-2 overflow-y-auto flex-1"></div>
                </div>

                <!-- Right: Blast Radius Impact Panel -->
                <div class="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[68vh]">
                    <div class="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Analisis Dampak (*Blast Radius*)</span>
                        <span id="infra-selected-badge" class="text-[11px] font-mono font-bold text-primary-600 dark:text-primary-400">Pilih node di kiri</span>
                    </div>
                    <div id="infra-impact-panel" class="p-5 overflow-y-auto flex-1"></div>
                </div>
            </div>
        </div>
    `;

    container.querySelector('#infra-search')?.addEventListener('input', App.debounce((e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderAll(container);
    }, 200));

    container.querySelector('#infra-refresh-btn')?.addEventListener('click', (e) => loadData(container, e.currentTarget));
    container.addEventListener('click', (e) => {
        const card = e.target.closest('[data-infra-asset]');
        if (card) {
            selectedAssetId = Number(card.dataset.infraAsset);
            renderAssetsList(container);
            renderImpactPanel(container);
            return;
        }
        const waBtn = e.target.closest('[data-infra-wa]');
        if (waBtn) {
            const phone = waBtn.dataset.infraWa;
            const client = waBtn.dataset.infraClient || 'Bapak/Ibu';
            const assetName = waBtn.dataset.infraAssetName || 'Infrastruktur';
            const msg = `Halo ${client}, kami menginformasikan sedang dilakukan pemeliharaan/pengecekan pada layanan ${assetName}. Tim kami terus memantau agar layanan tetap stabil.`;
            App.openWhatsApp(phone, msg);
        }
    });

    await loadData(container);
}

async function loadData(container, btn = null) {
    if (btn) App.btnLoading(btn, true);
    try {
        const res = await App.api('/company-assets/dependency-map');
        infraData = res?.data || { assets: [], domains: [], projects: [] };
        if (!selectedAssetId && infraData.assets.length) {
            selectedAssetId = Number(infraData.assets[0].id);
        }
        renderAll(container);
    } catch (err) {
        container.querySelector('#infra-impact-panel').innerHTML = `<div class="py-10 text-center text-xs text-rose-500">${App.escapeHtml(err.message || 'Gagal memuat peta infrastruktur')}</div>`;
    } finally {
        if (btn) App.btnLoading(btn, false);
    }
}

function extractHost(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    try {
        const u = new URL(s.startsWith('http://') || s.startsWith('https://') ? s : `https://${s}`);
        return (u.hostname || '').toLowerCase();
    } catch (_) {
        return s.replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
    }
}

function matchesIdentifier(targetRaw, identRaw) {
    const ident = String(identRaw || '').trim().toLowerCase();
    if (!ident) return false;
    const host = extractHost(targetRaw);
    if (!host) return false;
    if (host === ident) return true;
    // Cocokkan subdomain terhadap domain induk (mis. smkn5-ksp.crudworks.web.id -> crudworks.web.id)
    return ident.includes('.') && !/^\d{1,3}(\.\d{1,3}){3}$/.test(ident) && host.endsWith('.' + ident);
}

function getImpactForAsset(asset) {
    const ident = String(asset.identifier || '').trim();
    const domains = infraData.domains.filter((d) =>
        (asset.project_id && Number(d.project_id) === Number(asset.project_id)) ||
        (ident && (
            (d.ip_address && d.ip_address.trim().toLowerCase() === ident.toLowerCase()) ||
            matchesIdentifier(d.domain_name, ident)
        ))
    );
    const projects = infraData.projects.filter((p) =>
        (asset.project_id && Number(p.id) === Number(asset.project_id)) ||
        (ident && matchesIdentifier(p.app_url, ident)) ||
        domains.some((d) => d.project_id && Number(d.project_id) === Number(p.id))
    );
    const clientsMap = new Map();
    if (asset.client_id) {
        clientsMap.set(Number(asset.client_id), { id: asset.client_id, nama: asset.client_nama, telepon: asset.client_telepon });
    }
    domains.forEach((d) => {
        if (d.client_id) clientsMap.set(Number(d.client_id), { id: d.client_id, nama: d.client_nama, telepon: d.client_telepon });
    });
    projects.forEach((p) => {
        if (p.client_id) clientsMap.set(Number(p.client_id), { id: p.client_id, nama: p.client_nama, telepon: p.client_telepon });
    });
    return { domains, projects, clients: Array.from(clientsMap.values()) };
}

function renderAll(container) {
    const downDomains = infraData.domains.filter((d) => d.uptime_status === 'down').length;
    const warnAssets = infraData.assets.filter((a) => a.status === 'kadaluwarsa' || a.status === 'segera_kadaluwarsa').length;
    const cards = [
        { label: 'Node Infrastruktur', val: infraData.assets.length, icon: 'ri-server-line', cls: 'text-indigo-600 dark:text-indigo-400' },
        { label: 'Domain & SLA Aktif', val: infraData.domains.length, icon: 'ri-global-line', cls: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Domain Down', val: downDomains, icon: 'ri-error-warning-line', cls: downDomains > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Aset Perlu Perpanjang', val: warnAssets, icon: 'ri-alarm-line', cls: warnAssets > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300' }
    ];
    container.querySelector('#infra-kpi-grid').innerHTML = cards.map((c) => `
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase text-slate-500">${c.label}</span>
                <i class="${c.icon} ${c.cls} text-base"></i>
            </div>
            <div class="text-2xl font-black font-mono mt-1 ${c.cls}">${c.val}</div>
        </div>
    `).join('');

    renderAssetsList(container);
    renderImpactPanel(container);
}

function renderAssetsList(container) {
    const filtered = infraData.assets.filter((a) => {
        if (!searchQuery) return true;
        const hay = `${a.nama_aset} ${a.provider} ${a.identifier || ''} ${a.client_nama || ''} ${a.nama_project || ''}`.toLowerCase();
        return hay.includes(searchQuery);
    });
    container.querySelector('#infra-asset-count').textContent = `${filtered.length} node`;
    const listEl = container.querySelector('#infra-asset-list');
    if (!filtered.length) {
        listEl.innerHTML = '<div class="py-10 text-center text-xs text-slate-400">Tidak ada node infrastruktur yang cocok.</div>';
        return;
    }
    listEl.innerHTML = filtered.map((a) => {
        const active = Number(a.id) === Number(selectedAssetId);
        const impact = getImpactForAsset(a);
        const stCls = a.status === 'aktif'
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
        return `
            <button type="button" data-infra-asset="${a.id}" class="w-full text-left p-3.5 rounded-xl border transition ${active ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'}">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold text-slate-900 dark:text-white truncate">${App.escapeHtml(a.nama_aset)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${stCls}">${App.escapeHtml(a.status)}</span>
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between gap-2">
                    <span class="font-mono truncate">${App.escapeHtml(a.provider)} · ${App.escapeHtml(a.identifier || a.region || '-')}</span>
                    <span class="font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0">${impact.clients.length} klien</span>
                </div>
            </button>
        `;
    }).join('');
}

function renderImpactPanel(container) {
    const panel = container.querySelector('#infra-impact-panel');
    const badge = container.querySelector('#infra-selected-badge');
    const asset = infraData.assets.find((a) => Number(a.id) === Number(selectedAssetId));
    if (!asset) {
        badge.textContent = 'Belum ada node';
        panel.innerHTML = '<div class="py-12 text-center text-xs text-slate-400">Pilih salah satu node infrastruktur di panel kiri untuk melihat peta dampaknya.</div>';
        return;
    }

    const impact = getImpactForAsset(asset);
    badge.textContent = `${impact.clients.length} Klien · ${impact.projects.length} Proyek · ${impact.domains.length} Domain`;

    panel.innerHTML = `
        <div class="space-y-5 text-xs">
            <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <div class="text-[10px] font-bold uppercase text-primary-600 dark:text-primary-400">${App.escapeHtml(asset.kategori)} · ${App.escapeHtml(asset.provider)}</div>
                    <h3 class="text-base font-black text-slate-900 dark:text-white">${App.escapeHtml(asset.nama_aset)}</h3>
                    <div class="text-[11px] font-mono text-slate-500 mt-0.5">IP/ID: ${App.escapeHtml(asset.identifier || '-')} · Berakhir: ${App.formatDate(asset.tanggal_berakhir)}</div>
                </div>
                <a href="#/company-assets" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold shrink-0">Kelola Aset</a>
            </div>

            <div>
                <h4 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Klien Terdampak (${impact.clients.length})</h4>
                ${impact.clients.length ? `
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        ${impact.clients.map((cl) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="font-bold text-slate-800 dark:text-slate-100 truncate">${App.escapeHtml(cl.nama)}</div>
                                    <div class="text-[11px] font-mono text-slate-400">${App.escapeHtml(cl.telepon || '-')}</div>
                                </div>
                                ${cl.telepon ? `<button type="button" data-infra-wa="${App.escapeHtml(cl.telepon)}" data-infra-client="${App.escapeHtml(cl.nama)}" data-infra-asset-name="${App.escapeHtml(asset.nama_aset)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold shrink-0" title="Kirim info pemeliharaan via WhatsApp"><i class="ri-whatsapp-line mr-1"></i>Info WA</button>` : ''}
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-slate-400">Aset ini belum tertaut ke proyek atau klien tertentu (infrastruktur internal).</div>'}
            </div>

            <div>
                <h4 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Proyek &amp; Aplikasi Terkait (${impact.projects.length})</h4>
                ${impact.projects.length ? `
                    <div class="space-y-2">
                        ${impact.projects.map((p) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="font-bold text-slate-800 dark:text-slate-100 truncate">${App.escapeHtml(p.nama_project)} <span class="font-mono text-slate-400">(${App.escapeHtml(p.kode_project)})</span></div>
                                    <div class="text-[11px] font-mono text-slate-400 truncate">${App.escapeHtml(p.app_url || '-')}</div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">${App.escapeHtml(p.status)}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="text-slate-400">Tidak ada proyek tertaut.</div>'}
            </div>

            <div>
                <h4 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Domain &amp; SLA Terkait (${impact.domains.length})</h4>
                ${impact.domains.length ? `
                    <div class="space-y-2">
                        ${impact.domains.map((d) => `
                            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                <div class="min-w-0">
                                    <div class="font-bold text-slate-800 dark:text-slate-100 truncate">${App.escapeHtml(d.nama_aset)}</div>
                                    <div class="text-[11px] font-mono text-slate-400 truncate">${App.escapeHtml(d.domain_name || d.ip_address || '-')}</div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${d.uptime_status === 'down' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'} shrink-0">${App.escapeHtml((d.uptime_status || 'unknown').toUpperCase())}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="text-slate-400">Tidak ada domain SLA tertaut.</div>'}
            </div>
        </div>
    `;
}
