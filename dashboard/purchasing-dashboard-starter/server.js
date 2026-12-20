import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { registerApiRoutes } from './lib/routes.js';

dotenv.config();

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

const PORT = Number(process.env.PORT || 3000);
const MONDRIAN_API_URL = (process.env.MONDRIAN_API_URL || 'http://localhost/api/v1').replace(/\/$/, '');
const MONDRIAN_CATALOG = process.env.MONDRIAN_CATALOG || 'Purchasing';
const MONDRIAN_API_TOKEN = process.env.MONDRIAN_API_TOKEN || '';
const JPIVOT_URL = process.env.JPIVOT_URL || '';
const DATABASE_URL = process.env.DATABASE_URL || '';
const YEAR_CACHE_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 70_000;

const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      options: '-c default_transaction_read_only=on'
    })
  : null;

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use('/vendor/chart.js', express.static(path.join(__dirname, 'node_modules/chart.js/dist')));
app.use(express.static(path.join(__dirname, 'public')));

// -----------------------------------------------------------------------------
// MDX registry. Browser requests use queryId only; arbitrary SQL/MDX is rejected.
// -----------------------------------------------------------------------------

const queries = {
  q1Trend: {
    id: 'q1-trend', title: 'Q1 · Tren pembelian bulanan',
    question: 'Bagaimana tren nilai pembelian dari bulan ke bulan?',
    analysisSection: 'time', yearMode: 'trend',
    mdx: `
      SELECT
        {[Measures].[Line Total], [Measures].[Jumlah Purchase Order]} ON COLUMNS,
        [Order Date.Kalender].[Bulan].Members ON ROWS
      FROM [Purchasing]
    `
  },
  q2Vendor: {
    id: 'q2-vendor', title: 'Q2 · Top 10 vendor',
    question: 'Siapa 10 vendor dengan nilai pembelian terbesar?',
    analysisSection: 'vendor', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Line Total],
        [Measures].[Jumlah Purchase Order],
        [Measures].[Order Qty],
        [Measures].[Received Qty],
        [Measures].[Rejected Qty],
        [Measures].[Rejection Rate]
      } ON COLUMNS,
      NON EMPTY TopCount(
        [Vendor].[Vendor].Members,
        10,
        [Measures].[Line Total]
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  q3Rejection: {
    id: 'q3-rejection', title: 'Q3 · Rejection rate vendor',
    question: 'Vendor mana yang memiliki rejection rate tertinggi?',
    analysisSection: 'rejection', yearMode: 'slicer',
    mdx: `
      WITH SET [Vendor Pernah Kirim] AS
        Filter(
          [Vendor].[Vendor].Members,
          [Measures].[Received Qty] > 0
        )
      SELECT {
        [Measures].[Received Qty],
        [Measures].[Rejected Qty],
        [Measures].[Rejection Rate]
      } ON COLUMNS,
      NON EMPTY TopCount(
        [Vendor Pernah Kirim],
        10,
        [Measures].[Rejection Rate]
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  q4Shipping: {
    id: 'q4-shipping', title: 'Q4 · Kinerja metode pengiriman',
    question: 'Metode pengiriman mana yang paling banyak digunakan dan bagaimana kinerjanya?',
    analysisSection: 'shipping', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Jumlah Purchase Order],
        [Measures].[Line Total],
        [Measures].[Fulfillment Rate],
        [Measures].[Rejection Rate]
      } ON COLUMNS,
      NON EMPTY Order(
        [Ship Method].[Ship Method].Members,
        [Measures].[Jumlah Purchase Order],
        BDESC
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  q5Geography: {
    id: 'q5-geography', title: 'Q5 · Pembelian berdasarkan wilayah',
    question: 'Negara dan provinsi mana yang memiliki nilai pembelian terbesar?',
    analysisSection: 'geography', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Line Total],
        [Measures].[Jumlah Purchase Order]
      } ON COLUMNS,
      NON EMPTY Order(
        Hierarchize(
          Union(
            [Geography].[Negara].Members,
            [Geography].[Provinsi].Members
          )
        ),
        [Measures].[Line Total],
        DESC
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  aProduct: {
    id: 'a-product', title: 'Analysis · Kategori produk',
    question: 'Kategori produk mana yang menyumbang nilai pembelian terbesar?',
    analysisSection: 'product', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Line Total],
        [Measures].[Order Qty],
        [Measures].[Jumlah Baris Transaksi]
      } ON COLUMNS,
      NON EMPTY TopCount(
        [Produk].[Kategori].Members,
        10,
        [Measures].[Line Total]
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  aEmployee: {
    id: 'a-employee', title: 'Analysis · Karyawan',
    question: 'Karyawan mana yang menangani nilai pembelian terbesar?',
    analysisSection: 'employee', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Line Total],
        [Measures].[Jumlah Purchase Order]
      } ON COLUMNS,
      NON EMPTY TopCount(
        [Employee].[Employee].Members,
        10,
        [Measures].[Line Total]
      ) ON ROWS
      FROM [Purchasing]
    `
  },
  aPurchaseOrder: {
    id: 'a-purchase-order', title: 'Analysis · Purchase Order',
    question: 'Purchase Order mana yang memiliki nilai transaksi terbesar?',
    analysisSection: 'purchase-order', yearMode: 'slicer',
    mdx: `
      SELECT {
        [Measures].[Line Total],
        [Measures].[Jumlah Baris Transaksi]
      } ON COLUMNS,
      NON EMPTY TopCount(
        [Purchase Order].[Purchase Order ID].Members,
        10,
        [Measures].[Line Total]
      ) ON ROWS
      FROM [Purchasing]
    `
  }
};

const analysisQueryIds = ['q1-trend', 'q2-vendor', 'q3-rejection', 'a-product', 'a-employee', 'q4-shipping', 'q5-geography', 'a-purchase-order'];
const queryById = new Map(Object.values(queries).map((item) => [item.id, item]));

// -----------------------------------------------------------------------------
// Parameterized SQL registry for parity evidence. Only fixed SQL is executed.
// The browser supplies a year value, never SQL text.
// -----------------------------------------------------------------------------

const sqlEvidence = {
  summary: `
    SELECT
      d.tahun AS year,
      COALESCE(SUM(f.total_harga_baris), 0)::numeric AS line_total,
      COUNT(DISTINCT f.po_id)::bigint AS jumlah_po,
      COALESCE(SUM(f.qty_order), 0)::bigint AS order_qty,
      COALESCE(SUM(f.qty_diterima), 0)::bigint AS received_qty,
      COALESCE(SUM(f.qty_ditolak), 0)::bigint AS rejected_qty
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY d.tahun
    ORDER BY d.tahun
  `,
  vendor: `
    SELECT v.nama_vendor AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           COUNT(DISTINCT f.po_id)::bigint AS jumlah_po
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    JOIN public.dim_vendor v ON v.sk_vendor = f.sk_vendor
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY v.nama_vendor ORDER BY line_total DESC LIMIT 10
  `,
  product: `
    SELECT p.kategori AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           SUM(f.qty_order)::bigint AS order_qty
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    JOIN public.dim_produk p ON p.sk_produk = f.sk_produk
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY p.kategori ORDER BY line_total DESC LIMIT 10
  `,
  employee: `
    SELECT e.nama_lengkap AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           COUNT(DISTINCT f.po_id)::bigint AS jumlah_po
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    JOIN public.dim_karyawan e ON e.sk_karyawan = f.sk_karyawan
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY e.nama_lengkap ORDER BY line_total DESC LIMIT 10
  `,
  shipping: `
    SELECT s.nama_metode_kirim AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           COUNT(DISTINCT f.po_id)::bigint AS jumlah_po,
           CASE WHEN SUM(f.qty_order) = 0 THEN NULL
                ELSE SUM(f.qty_diterima)::numeric / SUM(f.qty_order) END AS fulfillment_rate,
           CASE WHEN SUM(f.qty_diterima) = 0 THEN NULL
                ELSE SUM(f.qty_ditolak)::numeric / SUM(f.qty_diterima) END AS rejection_rate
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    JOIN public.dim_ship_method s ON s.sk_ship_method = f.sk_ship_method
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY s.nama_metode_kirim ORDER BY jumlah_po DESC
  `,
  geography: `
    SELECT member, SUM(line_total)::numeric AS line_total, SUM(jumlah_po)::bigint AS jumlah_po
    FROM (
      SELECT g.negara AS member,
             SUM(f.total_harga_baris)::numeric AS line_total,
             COUNT(DISTINCT f.po_id)::bigint AS jumlah_po
      FROM public.fact_purchasing f
      JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
      JOIN public.dim_geography g ON g.sk_geography = f.sk_geography
      WHERE ($1::integer IS NULL OR d.tahun = $1)
      GROUP BY g.negara
      UNION ALL
      SELECT g.provinsi AS member,
             SUM(f.total_harga_baris)::numeric AS line_total,
             COUNT(DISTINCT f.po_id)::bigint AS jumlah_po
      FROM public.fact_purchasing f
      JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
      JOIN public.dim_geography g ON g.sk_geography = f.sk_geography
      WHERE ($1::integer IS NULL OR d.tahun = $1)
      GROUP BY g.provinsi
    ) geography_rows
    GROUP BY member ORDER BY line_total DESC LIMIT 10
  `,
  month: `
    SELECT d.nama_bulan AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           COUNT(DISTINCT f.po_id)::bigint AS jumlah_po
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY d.bulan, d.nama_bulan ORDER BY line_total DESC LIMIT 1
  `,
  rejection: `
    SELECT v.nama_vendor AS member,
           CASE WHEN SUM(f.qty_diterima) = 0 THEN NULL
                ELSE SUM(f.qty_ditolak)::numeric / SUM(f.qty_diterima) END AS rejection_rate
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    JOIN public.dim_vendor v ON v.sk_vendor = f.sk_vendor
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY v.nama_vendor
    HAVING SUM(f.qty_diterima) > 0
    ORDER BY rejection_rate DESC LIMIT 10
  `,
  purchaseOrder: `
    SELECT f.po_id::text AS member,
           SUM(f.total_harga_baris)::numeric AS line_total,
           COUNT(*)::bigint AS jumlah_baris
    FROM public.fact_purchasing f
    JOIN public.dim_tanggal d ON d.tanggal_key = f.sk_tanggal
    WHERE ($1::integer IS NULL OR d.tahun = $1)
    GROUP BY f.po_id ORDER BY line_total DESC LIMIT 10
  `
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function sendError(res, error, fallbackStatus = 502) {
  const status = Number.isInteger(error?.status) ? error.status : fallbackStatus;
  res.status(status).json({ error: error?.message || 'Terjadi kesalahan pada server.' });
}

function memberFromRow(row) {
  if (!row || typeof row !== 'object') return null;
  for (const value of Object.values(row)) {
    if (value && typeof value === 'object' && typeof value.uniqueName === 'string') return value;
  }
  return null;
}

function getRowMember(row) {
  if (!row || typeof row !== 'object') return '';
  for (const [key, value] of Object.entries(row)) {
    if (['Line Total', 'Jumlah Purchase Order', 'Order Qty', 'Received Qty', 'Rejected Qty', 'Fulfillment Rate', 'Rejection Rate', 'Jumlah Baris Transaksi'].includes(key)) continue;
    if (value && typeof value === 'object') return String(value.caption ?? value.value ?? '');
    if (typeof value === 'string') return value;
  }
  return '';
}

function getNumber(row, key) {
  const value = row?.[key];
  const candidate = value && typeof value === 'object' ? (value.value ?? value.caption) : value;
  if (candidate === null || candidate === undefined || candidate === '') return null;
  const number = Number(candidate);
  return Number.isFinite(number) ? number : null;
}

function firstRow(result) {
  return Array.isArray(result?.rows) ? (result.rows[0] || {}) : {};
}

function resolveYearNumber(yearLabel) {
  const value = Number(yearLabel);
  return Number.isInteger(value) && value >= 1900 && value <= 2200 ? value : null;
}

async function callMondrian(mdx, format = 'plain') {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (MONDRIAN_API_TOKEN) headers.Authorization = `Bearer ${MONDRIAN_API_TOKEN}`;

  let response;
  try {
    response = await fetch(`${MONDRIAN_API_URL}/query`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        catalog: MONDRIAN_CATALOG,
        query: mdx.trim(),
        format,
        maxRows: 10000,
        timeoutSeconds: 60
      })
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError'
      ? 'Permintaan ke eMondrian melewati batas waktu.'
      : `Tidak dapat menghubungi eMondrian: ${error.message}`);
  }

  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Respons eMondrian bukan JSON (HTTP ${response.status}): ${text.slice(0, 400)}`);
  }

  if (!response.ok || body?.code === 'QUERY_ERROR' || body?.error) {
    const details = body?.detail ?? body?.message ?? body?.error ?? body;
    const message = typeof details === 'string' ? details : JSON.stringify(details);
    throw new Error(`Query OLAP gagal: ${message}`);
  }
  return body;
}

let cachedYears = null;
let cachedYearsAt = 0;
let yearsInFlight = null;

async function getYears(force = false) {
  const cacheValid = cachedYears !== null && Date.now() - cachedYearsAt < YEAR_CACHE_MS;
  if (!force && cacheValid) return cachedYears;
  if (!force && yearsInFlight) return yearsInFlight;

  yearsInFlight = (async () => {
    const result = await callMondrian(`
      SELECT
        {[Measures].[Jumlah Purchase Order]} ON COLUMNS,
        NON EMPTY [Order Date.Kalender].[Tahun].Members ON ROWS
      FROM [Purchasing]
    `, 'detailed');

    const rows = Array.isArray(result.rows) ? result.rows : [];
    const years = rows.map((row) => {
      const member = memberFromRow(row);
      if (!member) return null;
      return {
        label: String(member.caption ?? member.value ?? ''),
        uniqueName: member.uniqueName
      };
    }).filter((item) => item && item.label && item.uniqueName);

    cachedYears = years;
    cachedYearsAt = Date.now();
    return years;
  })();

  try {
    return await yearsInFlight;
  } finally {
    yearsInFlight = null;
  }
}

async function applyYear(query, selectedYear, mode = 'slicer') {
  if (!selectedYear) return query;
  const years = await getYears();
  const selected = years.find((item) => item.uniqueName === selectedYear);
  if (!selected) {
    const error = new Error('Tahun tidak tersedia atau tidak memiliki transaksi.');
    error.status = 400;
    throw error;
  }

  // The month level is already on the Trend row axis. Descendants filters that
  // axis to the selected year without putting the same hierarchy on WHERE.
  if (mode === 'trend') {
    return query.replace(
      /\[Order Date\.Kalender\]\.\[Bulan\]\.Members\s+ON ROWS/i,
      `Descendants(${selected.uniqueName}, [Order Date.Kalender].[Bulan]) ON ROWS`
    );
  }

  return query.replace(/FROM\s+\[Purchasing\]\s*$/i, `FROM [Purchasing]\nWHERE (${selected.uniqueName})`);
}

async function runQueryDefinition(definition, selectedYear) {
  const mdx = await applyYear(definition.mdx, selectedYear, definition.yearMode);
  return callMondrian(mdx, 'plain');
}

async function validateSelectedYear(selectedYear) {
  if (!selectedYear) return { member: null, number: null };
  const years = await getYears();
  const member = years.find((item) => item.uniqueName === selectedYear);
  if (!member) {
    const error = new Error('Filter tahun tidak valid. Pilih tahun dari daftar yang tersedia.');
    error.status = 400;
    throw error;
  }
  return { member, number: resolveYearNumber(member.label) };
}

registerApiRoutes(app, {
  callMondrian,
  getYears,
  validateSelectedYear,
  runQueryDefinition,
  queryById,
  queries,
  analysisQueryIds,
  applyYear,
  getNumber,
  getRowMember,
  firstRow,
  sqlEvidence,
  pool,
  JPIVOT_URL,
  MONDRIAN_API_URL,
  MONDRIAN_CATALOG
});

// -----------------------------------------------------------------------------
// Page routes: three navigable pages.
// -----------------------------------------------------------------------------

app.get('/analysis', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'analysis.html')));
app.get('/olap', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'olap.html')));
app.get('/health', (_req, res) => res.redirect('/api/health'));
app.get(/.*/, (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const server = app.listen(PORT, () => {
  console.log('');
  console.log('==============================================');
  console.log('         PURCHASING DATA WAREHOUSE');
  console.log('==============================================');
  console.log(`Dashboard : http://localhost:${PORT}`);
  console.log(`Analysis  : http://localhost:${PORT}/analysis`);
  console.log(`OLAP View : http://localhost:${PORT}/olap`);
  console.log(`eMondrian : ${MONDRIAN_API_URL}`);
  console.log(`Catalog   : ${MONDRIAN_CATALOG}`);
  console.log(`SQL proof : ${pool ? 'configured' : 'not configured'}`);
  console.log(`JPivot    : ${JPIVOT_URL ? 'configured' : 'not configured (Tomcat 9 setup required)'}`);
  console.log('==============================================');
  console.log('');
});

async function shutdown() {
  server.close();
  if (pool) await pool.end();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export default app;
