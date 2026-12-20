const byId = (id) => document.getElementById(id);
function setConnection(ok, message) {
  byId('connectionDot').className = `status-dot ${ok ? 'ok' : 'bad'}`;
  byId('connectionTitle').textContent = ok ? 'OLAP Connected' : 'OLAP Disconnected';
  byId('connectionMessage').textContent = message;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
async function loadYears() {
  const response = await fetch('/api/years');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Daftar tahun gagal dimuat.');
  const select = byId('yearFilter');
  const fromUrl = new URLSearchParams(location.search).get('year') || '';
  select.innerHTML = '<option value="">Semua Tahun</option>';
  for (const year of data.years || []) {
    const option = document.createElement('option'); option.value = year.uniqueName; option.textContent = year.label; select.append(option);
  }
  if ([...select.options].some((option) => option.value === fromUrl)) select.value = fromUrl;
  syncLinks();
}
function syncLinks() {
  const year = byId('yearFilter').value;
  document.querySelectorAll('.nav-link, .footer a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('/')) return;
    const url = new URL(href, location.origin);
    if (year) url.searchParams.set('year', year); else url.searchParams.delete('year');
    link.href = url.pathname + url.search + url.hash;
  });
}
async function loadQueryCatalog() {
  const response = await fetch('/api/olap/queries');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Katalog query tidak dapat dimuat.');
  const list = byId('queryList');
  list.innerHTML = '';
  for (const query of data.queries) {
    const article = document.createElement('article');
    article.className = 'query-card'; article.id = query.id;
    article.innerHTML = `<h3>${escapeHtml(query.title)}</h3><p>${escapeHtml(query.question)}</p><div class="query-actions"><button type="button" data-run="${escapeHtml(query.id)}">Jalankan query</button><a href="/analysis#${escapeHtml(query.analysisSection || '')}">Kembali ke Analysis →</a></div><div class="query-result" aria-live="polite"></div>`;
    article.querySelector('button').addEventListener('click', () => runQuery(query.id, article.querySelector('.query-result')));
    list.append(article);
  }
}
async function runQuery(queryId, output) {
  output.innerHTML = '<div class="status-message">Menjalankan query OLAP…</div>';
  try {
    const url = new URL(`/api/olap/run/${encodeURIComponent(queryId)}`, location.origin);
    const year = byId('yearFilter').value;
    if (year) url.searchParams.set('year', year);
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Query gagal.');
    const rows = data.result?.rows || [];
    output.innerHTML = `<p><strong>${escapeHtml(data.title)}</strong> · ${rows.length} baris</p><pre>${escapeHtml(JSON.stringify(rows, null, 2))}</pre>`;
  } catch (error) {
    output.innerHTML = `<div class="status-message">${escapeHtml(error.message)}</div>`;
  }
}
async function loadJPivotConfig() {
  const container = byId('jpivotContainer');
  const response = await fetch('/api/site-config');
  const config = await response.json();
  if (config.jpivotConfigured && config.jpivotUrl) {
    const safeUrl = new URL(config.jpivotUrl, location.origin);
    if (!['http:', 'https:'].includes(safeUrl.protocol)) throw new Error('URL JPivot harus menggunakan HTTP atau HTTPS.');
    container.innerHTML = '';
    const iframe = document.createElement('iframe'); iframe.className = 'jpivot-frame'; iframe.title = 'JPivot Workbench'; iframe.src = safeUrl.href; iframe.loading = 'lazy';
    container.append(iframe);
  } else {
    container.textContent = 'JPivot belum dikonfigurasi. Rubrik tugas mensyaratkan Mondrian + JPivot yang berjalan pada Tomcat 9. eMondrian REST API yang saat ini dipakai untuk query dashboard belum menggantikan persyaratan tersebut. Setelah aplikasi JPivot dideploy di Tomcat 9, isi JPIVOT_URL pada .env dengan URL konteks JPivot yang benar.';
  }
}
async function initialize() {
  try {
    await loadYears();
    await loadQueryCatalog();
    await loadJPivotConfig();
    setConnection(true, 'Catalog Purchasing dapat diakses melalui backend.');
  } catch (error) {
    byId('errorBanner').classList.remove('hidden'); byId('errorText').textContent = error.message;
    setConnection(false, 'Periksa layanan eMondrian.');
  }
}
byId('yearFilter').addEventListener('change', () => { syncLinks(); document.querySelectorAll('.query-result').forEach((el) => { el.textContent = 'Filter tahun berubah. Jalankan query kembali untuk melihat hasil terbaru.'; }); });
byId('resetButton').addEventListener('click', () => { byId('yearFilter').value = ''; syncLinks(); });
byId('retryButton').addEventListener('click', initialize);
initialize();
