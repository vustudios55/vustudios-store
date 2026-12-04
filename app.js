const CSV_FILE = 'vustudios_products.csv';
let allProducts = [];
let activeCategory = 'all';

document.getElementById('yearNow').textContent = new Date().getFullYear();

// Tự động tải file CSV kèm tham số chống lưu cache cũ
function loadCatalog() {
  Papa.parse(`${CSV_FILE}?v=${Date.now()}`, {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: function (results) {
      allProducts = results.data.map(item => ({
        id: Number(item.id),
        slug: item.slug || '',
        name: item.name || item.original_name || 'Untitled Asset',
        category_id: item.category_id || 'khac',
        category_name: item.category_name || 'Khác',
        price_usd: parseFloat(item.price_usd) || 0,
        pageviews: parseInt(item.pageviews, 10) || 0,
        downloads: parseInt(item.downloads, 10) || 0,
        platform: item.platform || 'Unity Package',
        sketchfab_uid: (item.sketchfab_uid || '').trim()
      }));
      renderCategories();
      renderProducts();
    },
    error: function (err) {
      document.getElementById('resultCount').textContent = 'Lỗi không đọc được file CSV: ' + err.message;
    }
  });
}

function renderCategories() {
  const bar = document.getElementById('categoryBar');
  const counts = {};
  allProducts.forEach(p => {
    counts[p.category_id] = { name: p.category_name, count: (counts[p.category_id]?.count || 0) + 1 };
  });

  let html = `<button onclick="selectCategory('all')" class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
    activeCategory === 'all' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
  }">Tất cả (${allProducts.length})</button>`;

  Object.entries(counts).forEach(([id, info]) => {
    const isActive = activeCategory === id;
    html += `<button onclick="selectCategory('${id}')" class="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
      isActive ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
    }">${info.name} (${info.count})</button>`;
  });

  bar.innerHTML = html;
}

function selectCategory(catId) {
  activeCategory = catId;
  renderCategories();
  renderProducts();
}

function renderProducts() {
  const keyword = document.getElementById('searchInput').value.toLowerCase().trim();
  const sortBy = document.getElementById('sortSelect').value;
  const only3d = document.getElementById('only3dToggle').checked;

  let filtered = allProducts.filter(p => {
    const matchCat = activeCategory === 'all' || p.category_id === activeCategory;
    const matchKey = !keyword || p.name.toLowerCase().includes(keyword) || p.category_name.toLowerCase().includes(keyword);
    const match3d = !only3d || p.sketchfab_uid.length > 0;
    return matchCat && matchKey && match3d;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'featured') {
      const aHas3d = a.sketchfab_uid ? 1 : 0;
      const bHas3d = b.sketchfab_uid ? 1 : 0;
      if (bHas3d !== aHas3d) return bHas3d - aHas3d;
      return b.pageviews - a.pageviews;
    }
    if (sortBy === 'popular') return b.pageviews - a.pageviews;
    if (sortBy === 'price_asc') return a.price_usd - b.price_usd;
    if (sortBy === 'price_desc') return b.price_usd - a.price_usd;
    if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
    return 0;
  });

  document.getElementById('resultCount').textContent = `Hiển thị ${filtered.length} / ${allProducts.length} gói sản phẩm`;

  const grid = document.getElementById('productGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-16 text-slate-500">Không tìm thấy gói tài nguyên nào phù hợp.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const isFree = p.price_usd === 0;
    const priceLabel = isFree ? 'MIỄN PHÍ' : `$${p.price_usd.toFixed(2)}`;
    const priceClass = isFree ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    const has3d = p.sketchfab_uid.length > 0;

    return `
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between transition duration-200 card-hover">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <span class="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300">${p.category_name}</span>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-md border ${priceClass}">${priceLabel}</span>
          </div>
          <h2 class="font-semibold text-base text-slate-100 leading-snug mb-2 line-clamp-2" title="${p.name}">${p.name}</h2>
          <div class="text-xs text-slate-400 flex items-center gap-3 mb-4">
            <span>📦 ${p.platform}</span>
            <span>👁️ ${p.pageviews} lượt xem</span>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          ${has3d
            ? `<button onclick="open3D('${p.sketchfab_uid}', '${p.name.replace(/'/g, "\\'")}', '${p.category_name} • ${priceLabel}')"
                class="w-full py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition flex items-center justify-center gap-1.5">
                <span>🧊 Xem mô hình 3D</span>
               </button>`
            : `<a href="https://assetstore.unity.com/?q=${encodeURIComponent(p.name)}" target="_blank" rel="noopener"
                class="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs transition text-center">
                Tìm trên Unity Store ↗
               </a>`
          }
        </div>
      </div>
    `;
  }).join('');
}

function open3D(uid, title, meta) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalMeta').textContent = meta;
  document.getElementById('modalBody').innerHTML = `
    <iframe title="${title}" class="w-full h-full border-0"
      allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen
      src="https://sketchfab.com/models/${uid}/embed?autostart=1&ui_theme=dark">
    </iframe>`;
  const modal = document.getElementById('previewModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeModal() {
  const modal = document.getElementById('previewModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.getElementById('modalBody').innerHTML = '';
}

document.getElementById('searchInput').addEventListener('input', renderProducts);
document.getElementById('sortSelect').addEventListener('change', renderProducts);
document.getElementById('only3dToggle').addEventListener('change', renderProducts);

loadCatalog();