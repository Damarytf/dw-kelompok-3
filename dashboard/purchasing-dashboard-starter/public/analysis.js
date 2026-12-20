const el = (id) => document.getElementById(id);

// Escape dynamic text before inserting values into generated HTML.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>\"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '\"': '&quot;',
      "'": '&#39;'
    };
    return entities[character];
  });
}
const fmt = (value, decimals = 2) => {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: decimals }).format(n) : '—';
};
const pct = (value) => value === null || value === undefined ? '—' : `${fmt(Number(value) * 100, 2)}%`;
function setConnection(ok, message) {
  el('connectionDot').className = `status-dot ${ok ? 'ok' : 'bad'}`;
  el('connectionTitle').textContent = ok ? 'OLAP Connected' : 'OLAP Disconnected';
  el('connectionMessage').textContent = message;
}
function showError(message) {
  el('errorBanner').classList.remove('hidden');
  el('errorText').textContent = message;
}
function setData(key, value) {
  document.querySelectorAll(`[data-v="${key}"]`).forEach((node) => { node.textContent = value ?? '—'; });
}
function firstRow(result) { return Array.isArray(result?.rows) ? (result.rows[0] || {}) : {}; }
function rowMember(row) {
  const measures = new Set(['Line Total', 'Jumlah Purchase Order', 'Order Qty', 'Received Qty', 'Rejected Qty', 'Fulfillment Rate', 'Rejection Rate', 'Jumlah Baris Transaksi']);
  for (const [key, value] of Object.entries(row || {})) {
    if (measures.has(key)) continue;
    if (value && typeof value === 'object') return String(value.caption ?? value.value ?? '');
    if (typeof value === 'string') return value;
  }
  return '';
}
function metric(row, key) {
  const value = row?.[key];
  const raw = value && typeof value === 'object' ? (value.value ?? value.caption) : value;
  const number = Number(raw);
  return raw === null || raw === undefined || raw === '' || !Number.isFinite(number) ? null : number;
}
async function loadYears() {
  const response = await fetch('/api/years');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Daftar tahun tidak dapat dimuat.');
  const select = el('yearFilter');
  const fromUrl = new URLSearchParams(location.search).get('year') || '';
  const old = select.value || fromUrl;
  select.innerHTML = '<option value="">Semua Tahun</option>';
  for (const year of data.years || []) {
    const option = document.createElement('option');
    option.value = year.uniqueName;
    option.textContent = year.label;
    select.append(option);
  }
  if ([...select.options].some((option) => option.value === old)) select.value = old;
  syncLinks();
}
function syncLinks() {
  const year = el('yearFilter').value;
  document.querySelectorAll('.nav-link, .footer a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    const url = new URL(href, location.origin);
    if (year) url.searchParams.set('year', year); else url.searchParams.delete('year');
    link.href = url.pathname + url.search + url.hash;
  });
}
async function loadSqlEvidence(year, analysisData) {
  const target = el('sqlEvidence');
  if (!year) {
    target.textContent = 'Pilih satu tahun untuk menampilkan bukti perbandingan SQL per tahun.';
    return;
  }
  const url = new URL('/api/sql/evidence', location.origin);
  url.searchParams.set('year', year);
  const response = await fetch(url);
  const evidence = await response.json();
  if (!response.ok || !evidence.configured) {
    target.textContent = evidence.message || evidence.error || 'Koneksi SQL baca-saja belum dikonfigurasi.';
    return;
  }

  const trendRows = analysisData.data?.['q1-trend']?.rows || [];
  const topMonthMdxRow = trendRows.reduce((best, row) => {
    const value = metric(row, 'Line Total');
    const bestValue = best ? metric(best, 'Line Total') : null;
    return value !== null && (bestValue === null || value > bestValue) ? row : best;
  }, null) || {};
  const mappings = [
    { label: 'Bulan', mdxRow: topMonthMdxRow, sqlRow: evidence.dimensions?.month?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' },
    { label: 'Vendor', mdxRow: firstRow(analysisData.data?.['q2-vendor']), sqlRow: evidence.dimensions?.vendor?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' },
    { label: 'Rejection vendor', mdxRow: firstRow(analysisData.data?.['q3-rejection']), sqlRow: evidence.dimensions?.rejection?.[0] || {}, measure: 'Rejection Rate', sqlMeasure: 'rejection_rate' },
    { label: 'Kategori produk', mdxRow: firstRow(analysisData.data?.['a-product']), sqlRow: evidence.dimensions?.product?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' },
    { label: 'Karyawan', mdxRow: firstRow(analysisData.data?.['a-employee']), sqlRow: evidence.dimensions?.employee?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' },
    { label: 'Metode pengiriman', mdxRow: firstRow(analysisData.data?.['q4-shipping']), sqlRow: evidence.dimensions?.shipping?.[0] || {}, measure: 'Jumlah Purchase Order', sqlMeasure: 'jumlah_po' },
    { label: 'Negara', mdxRow: firstRow(analysisData.data?.['q5-geography']), sqlRow: evidence.dimensions?.geography?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' },
    { label: 'Purchase Order', mdxRow: firstRow(analysisData.data?.['a-purchase-order']), sqlRow: evidence.dimensions?.purchaseOrder?.[0] || {}, measure: 'Line Total', sqlMeasure: 'line_total' }
  ];

  const rows = mappings.map((item) => {
    const mdxRow = item.mdxRow;
    const sqlRow = item.sqlRow;
    const mdxName = rowMember(mdxRow);
    const sqlName = String(sqlRow.member ?? '');
    const mdxValue = metric(mdxRow, item.measure);
    const sqlValue = sqlRow[item.sqlMeasure] === null || sqlRow[item.sqlMeasure] === undefined ? null : Number(sqlRow[item.sqlMeasure]);
    const difference = mdxValue === null || sqlValue === null ? null : mdxValue - sqlValue;
    const tolerance = Math.max(0.01, Math.abs(sqlValue || 0) * 0.000001);
    const sameName = mdxName.trim().toLocaleLowerCase() === sqlName.trim().toLocaleLowerCase();
    const matches = difference !== null && sameName && Math.abs(difference) <= tolerance;
    return `<tr><td>${item.label}</td><td>${escapeHtml(mdxName || '—')}</td><td>${fmt(mdxValue)}</td><td>${escapeHtml(sqlName || '—')}</td><td>${fmt(sqlValue)}</td><td>${matches ? 'Cocok' : 'Periksa'}</td></tr>`;
  }).join('');

  const summary = evidence.summary || {};
  target.innerHTML = `<div class="table-scroll"><table class="proof-table"><thead><tr><th>Bagian</th><th>Anggota OLAP</th><th>Nilai OLAP</th><th>Anggota SQL</th><th>Nilai SQL</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div><p>Ringkasan SQL tahun ${Number(evidence.year)}: Line Total <strong>${fmt(summary.line_total)}</strong> · Jumlah PO <strong>${fmt(summary.jumlah_po, 0)}</strong>. Query SQL menggunakan parameter $1 dan user baca-saja.</p>`;
}
async function loadAnalysis() {
  el('errorBanner').classList.add('hidden');
  try {
    await loadYears();
    const year = el('yearFilter').value;
    const url = new URL('/api/analysis', location.origin);
    if (year) url.searchParams.set('year', year);
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request gagal (${response.status}).`);
    const f = data.findings || {};
    setData('topMonthName', f.topMonth?.name || '—');
    setData('topMonthValue', fmt(f.topMonth?.value));
    setData('topVendorName', f.topVendor?.name || '—');
    setData('topVendorValue', fmt(f.topVendor?.value));
    setData('topVendorShare', pct(f.topVendor?.share));
    setData('rejectionVendorName', f.highestRejection?.name || '—');
    setData('rejectionRate', pct(f.highestRejection?.value));
    setData('productName', f.topProduct?.name || '—');
    setData('productValue', fmt(f.topProduct?.value));
    setData('employeeName', f.topEmployee?.name || '—');
    setData('employeeValue', fmt(f.topEmployee?.value));
    setData('shippingName', f.topShipping?.name || '—');
    setData('shippingPO', fmt(f.topShipping?.value, 0));
    setData('shippingFulfillment', pct(f.topShipping?.fulfillment));
    setData('geographyName', f.topGeography?.name || '—');
    setData('geographyValue', fmt(f.topGeography?.value));
    setData('purchaseOrderName', f.topPurchaseOrder?.name || '—');
    setData('purchaseOrderValue', fmt(f.topPurchaseOrder?.value));
    setData('recoVendorName', f.highestRejection?.name || 'vendor tersebut');
    setData('recoProductName', f.topProduct?.name || 'kategori tersebut');
    const stamp = new Date(data.refreshedAt);
    el('lastUpdated').textContent = `Diperbarui ${stamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    setConnection(true, 'Terhubung ke cube Purchasing.');
    await loadSqlEvidence(year, data);
  } catch (error) {
    showError(error.message);
    setConnection(false, 'Periksa layanan eMondrian dan PostgreSQL.');
  }
}
el('yearFilter').addEventListener('change', () => { syncLinks(); loadAnalysis(); });
el('resetButton').addEventListener('click', () => { el('yearFilter').value = ''; syncLinks(); loadAnalysis(); });
el('retryButton').addEventListener('click', loadAnalysis);
loadAnalysis();
