const fmtNumber = (value, decimals = 0) => {
  const n = numeric(value);
  if (n === null) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(n);
};
const fmtPercent = (value) => {
  const n = numeric(value);
  if (n === null) return '—';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n * 100)}%`;
};
function numeric(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function getRows(result) { return Array.isArray(result?.rows) ? result.rows : []; }
function getVal(row, key) {
  const value = row?.[key];
  if (value && typeof value === 'object') return value.value ?? value.caption ?? null;
  return value ?? null;
}
function getMember(row, keys) {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== null && value !== undefined && value !== '') {
      if (typeof value === 'object') return value.caption ?? value.value ?? '';
      return value;
    }
  }
  // Fallback: the REST API may use a combined hierarchy caption for a mixed-level axis.
  for (const [key, value] of Object.entries(row || {})) {
    if (!['Line Total', 'Jumlah Purchase Order', 'Order Qty', 'Received Qty', 'Rejected Qty', 'Fulfillment Rate', 'Rejection Rate'].includes(key)) {
      if (value && typeof value === 'object') return value.caption ?? value.value ?? '';
      if (typeof value === 'string') return value;
    }
  }
  return '';
}
function firstRow(result) { return getRows(result)[0] || {}; }

const chartRefs = {};
function createOrUpdateChart(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas || !window.Chart) return;
  if (chartRefs[id]) {
    chartRefs[id].data = config.data;
    chartRefs[id].options = config.options;
    chartRefs[id].update();
  } else {
    chartRefs[id] = new Chart(canvas, config);
  }
}
const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#17243b', padding: 10, titleFont: { family: 'DM Sans' }, bodyFont: { family: 'DM Sans' } } },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#8795a8', font: { family: 'DM Sans', size: 9 }, maxRotation: 0 } },
    y: { grid: { color: '#edf1f5' }, ticks: { color: '#8795a8', font: { family: 'DM Sans', size: 9 } }, border: { display: false } }
  }
};

function setConnection(ok, message) {
  const dot = document.getElementById('connectionDot');
  dot.className = `status-dot ${ok ? 'ok' : 'bad'}`;
  document.getElementById('connectionTitle').textContent = ok ? 'OLAP Connected' : 'OLAP Disconnected';
  document.getElementById('connectionMessage').textContent = message;
}
function showError(message) {
  document.getElementById('errorBanner').classList.remove('hidden');
  document.getElementById('errorText').textContent = message;
  setConnection(false, 'Periksa layanan eMondrian.');
}
function clearError() { document.getElementById('errorBanner').classList.add('hidden'); }

async function loadYears() {
  const response = await fetch('/api/years');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Tidak dapat memuat daftar tahun.');
  const select = document.getElementById('yearFilter');
  const requestedYear = new URLSearchParams(window.location.search).get('year');
  const selected = select.value || requestedYear || '';
  select.innerHTML = '<option value="">Semua Tahun</option>';
  for (const year of data.years || []) {
    const option = document.createElement('option');
    option.value = year.uniqueName;
    option.textContent = year.label;
    select.append(option);
  }
  if ([...select.options].some((option) => option.value === selected)) select.value = selected;
}

function renderKpis(data) {
  const row = firstRow(data.summary);
  document.getElementById('kpiPurchase').textContent = fmtNumber(getVal(row, 'Line Total'), 2);
  document.getElementById('kpiPO').textContent = fmtNumber(getVal(row, 'Jumlah Purchase Order'));
  document.getElementById('kpiFulfillment').textContent = fmtPercent(getVal(row, 'Fulfillment Rate'));
  document.getElementById('kpiRejection').textContent = fmtPercent(getVal(row, 'Rejection Rate'));
}
function renderTrend(data) {
  const rows = getRows(data.trend);
  const labels = rows.map((row) => String(getMember(row, ['Bulan', 'Tahun', 'Order Date.Kalender']) || '—'));
  const values = rows.map((row) => numeric(getVal(row, 'Line Total')) ?? 0);
  createOrUpdateChart('trendChart', {
    type: 'line',
    data: { labels, datasets: [{ label: 'Nilai Pembelian', data: values, borderColor: '#4c7bd0', backgroundColor: 'rgba(76,123,208,.10)', fill: true, tension: .32, pointRadius: 2.5, pointHoverRadius: 5, borderWidth: 2 }] },
    options: { ...baseOptions, scales: { ...baseOptions.scales, x: { ...baseOptions.scales.x, ticks: { ...baseOptions.scales.x.ticks, autoSkip: false, maxRotation: 60, minRotation: 45 } } }, plugins: { ...baseOptions.plugins, legend: { display: false } } }
  });
}
function renderVendorChart(data) {
  const rows = getRows(data.vendors);
  const labels = rows.map((row) => String(getMember(row, ['Vendor']) || 'Vendor'));
  const values = rows.map((row) => numeric(getVal(row, 'Line Total')) ?? 0);
  createOrUpdateChart('vendorChart', {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: '#7596d7', borderRadius: 4, barThickness: 12 }] },
    options: { ...baseOptions, indexAxis: 'y', scales: { x: { ...baseOptions.scales.y, beginAtZero: true }, y: { ...baseOptions.scales.x, ticks: { ...baseOptions.scales.x.ticks, autoSkip: false } } } }
  });
  const tbody = document.getElementById('vendorTable');
  tbody.innerHTML = rows.length ? rows.map((row) => `<tr><td>${escapeHtml(getMember(row, ['Vendor']) || '—')}</td><td>${fmtNumber(getVal(row, 'Line Total'), 2)}</td></tr>`).join('') : emptyRow(2);
}
function renderRejection(data) {
  const rows = getRows(data.rejection);
  const labels = rows.map((row) => String(getMember(row, ['Vendor']) || 'Vendor'));
  const values = rows.map((row) => (numeric(getVal(row, 'Rejection Rate')) ?? 0) * 100);
  createOrUpdateChart('rejectionChart', {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: '#d99a57', borderRadius: 4, barThickness: 12 }] },
    options: { ...baseOptions, indexAxis: 'y', scales: { x: { ...baseOptions.scales.x, beginAtZero: true, ticks: { ...baseOptions.scales.x.ticks, callback: (v) => `${v}%` } }, y: { ...baseOptions.scales.y, ticks: { ...baseOptions.scales.y.ticks, autoSkip: false } } } }
  });
}
function renderShipping(data) {
  const rows = getRows(data.shipping);
  const labels = rows.map((row) => String(getMember(row, ['Ship Method']) || 'Metode'));
  const values = rows.map((row) => numeric(getVal(row, 'Jumlah Purchase Order')) ?? 0);
  createOrUpdateChart('shippingChart', {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Jumlah PO', data: values, backgroundColor: '#6da995', borderRadius: 5, maxBarThickness: 42 }] },
    options: { ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales.y, beginAtZero: true }, x: { ...baseOptions.scales.x, ticks: { ...baseOptions.scales.x.ticks, maxRotation: 20 } } } }
  });
}
function renderGeography(data) {
  const rows = getRows(data.geography);
  const tbody = document.getElementById('geographyTable');
  tbody.innerHTML = rows.length ? rows.map((row) => {
    const country = getVal(row, 'Negara');
    const province = getVal(row, 'Provinsi');
    const isProvince = province !== null && province !== undefined && province !== '';
    const label = isProvince ? province : (country || getMember(row, ['Geography']));
    return `<tr><td>${escapeHtml(label || '—')}</td><td>${isProvince ? 'Provinsi' : 'Negara'}</td><td>${fmtNumber(getVal(row, 'Line Total'), 2)}</td><td>${fmtNumber(getVal(row, 'Jumlah Purchase Order'))}</td></tr>`;
  }).join('') : emptyRow(4);
}
function emptyRow(columns) { return `<tr><td colspan="${columns}" class="empty-cell">Tidak ada baris data dari OLAP untuk query ini.</td></tr>`; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

async function loadDashboard() {
  const refresh = document.getElementById('refreshButton');
  refresh.classList.add('loading');
  clearError();
  try {
    await loadYears();
    updatePageLinks();
    const year = document.getElementById('yearFilter').value;
    const url = new URL('/api/dashboard', window.location.origin);
    if (year) url.searchParams.set('year', year);
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request gagal (${response.status}).`);
    const viewData = { ...data, trend: data.questions['q1-trend'], vendors: data.questions['q2-vendor'], rejection: data.questions['q3-rejection'], shipping: data.questions['q4-shipping'], geography: data.questions['q5-geography'] };
    renderKpis(data);
    renderTrend(viewData);
    renderVendorChart(viewData);
    renderRejection(viewData);
    renderShipping(viewData);
    renderGeography(viewData);
    const date = new Date(data.refreshedAt);
    document.getElementById('lastUpdated').textContent = `Diperbarui ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    setConnection(true, 'Terhubung ke cube Purchasing.');
    clearError();
  } catch (error) {
    showError(error.message);
  } finally {
    refresh.classList.remove('loading');
  }
}

function updatePageLinks() {
  const year = document.getElementById('yearFilter')?.value || '';
  document.querySelectorAll('.nav-link, .footer a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    const url = new URL(href, window.location.origin);
    if (year) url.searchParams.set('year', year); else url.searchParams.delete('year');
    link.href = url.pathname + url.search + url.hash;
  });
}

document.getElementById('refreshButton').addEventListener('click', loadDashboard);
document.getElementById('retryButton').addEventListener('click', loadDashboard);
document.getElementById('yearFilter').addEventListener('change', () => { updatePageLinks(); loadDashboard(); });
document.getElementById('resetButton').addEventListener('click', () => {
  document.getElementById('yearFilter').value = '';
  updatePageLinks();
  loadDashboard();
});
loadDashboard();
