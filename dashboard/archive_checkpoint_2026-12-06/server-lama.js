
import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

// =====================================================
// 1. CONFIGURATION
// =====================================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const PORT = Number(process.env.PORT || 3000);

const MONDRIAN_API_URL = (
  process.env.MONDRIAN_API_URL || 'http://localhost/api/v1'
).replace(/\/$/, '');

const MONDRIAN_CATALOG = process.env.MONDRIAN_CATALOG || 'Purchasing';
const MONDRIAN_API_TOKEN = process.env.MONDRIAN_API_TOKEN || '';

const YEAR_CACHE_MS = 5 * 60 * 1000;

// =====================================================
// 2. MIDDLEWARE
// =====================================================

app.use(express.json());

app.use(
  '/vendor/chart.js',
  express.static(path.join(__dirname, 'node_modules/chart.js/dist'))
);

app.use(express.static(path.join(__dirname, 'public')));

// =====================================================
// 3. CACHE
// =====================================================

let cachedYears = null;
let cachedYearsAt = 0;

// =====================================================
// 4. MDX QUERIES
// =====================================================

const mdx = {

  // Available years with purchasing transactions
  years: `
    SELECT
      {[Measures].[Jumlah Purchase Order]} ON COLUMNS,
      NON EMPTY [Order Date.Kalender].[Tahun].Members ON ROWS
    FROM [Purchasing]
  `,

  // Main dashboard summary
  summary: `
    SELECT {
      [Measures].[Line Total],
      [Measures].[Jumlah Purchase Order],
      [Measures].[Fulfillment Rate],
      [Measures].[Rejection Rate],
      [Measures].[Order Qty],
      [Measures].[Received Qty],
      [Measures].[Rejected Qty]
    } ON COLUMNS
    FROM [Purchasing]
  `,

  // Purchasing performance trend
  trend: `
    SELECT
      {
        [Measures].[Line Total],
        [Measures].[Jumlah Purchase Order]
      } ON COLUMNS,
      NON EMPTY Hierarchize(
        Union(
          [Order Date.Kalender].[Tahun].Members,
          [Order Date.Kalender].[Kuartal].Members
        )
      ) ON ROWS
    FROM [Purchasing]
  `,

  // Top 10 vendors by transaction value
  vendors: `
    SELECT {
      [Measures].[Line Total],
      [Measures].[Jumlah Purchase Order],
      [Measures].[Order Qty]
    } ON COLUMNS,
    NON EMPTY TopCount(
      [Vendor].[Vendor].Members,
      10,
      [Measures].[Line Total]
    ) ON ROWS
    FROM [Purchasing]
  `,

  // Vendor rejection performance
  rejection: `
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
  `,

  // Shipping method performance
  shipping: `
    SELECT {
      [Measures].[Jumlah Purchase Order],
      [Measures].[Line Total],
      [Measures].[Fulfillment Rate],
      [Measures].[Rejection Rate]
    } ON COLUMNS,
    NON EMPTY Order(
      [Ship Method].[Ship Method].Members,
      [Measures].[Line Total],
      BDESC
    ) ON ROWS
    FROM [Purchasing]
  `,

  // Purchasing distribution by geography
  geography: `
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
};

// =====================================================
// 5. EMONDRIAN API
// =====================================================

async function callMondrian(query, format = 'plain') {

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  if (MONDRIAN_API_TOKEN) {
    headers.Authorization = `Bearer ${MONDRIAN_API_TOKEN}`;
  }

  const response = await fetch(`${MONDRIAN_API_URL}/query`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      catalog: MONDRIAN_CATALOG,
      query: query.trim(),
      format,
      maxRows: 10000,
      timeoutSeconds: 60
    })
  });

  const bodyText = await response.text();

  let body;

  try {
    body = bodyText ? JSON.parse(bodyText) : {};
  } catch {
    throw new Error(
      `Respons eMondrian bukan JSON. HTTP ${response.status}.`
    );
  }

  if (!response.ok) {
  const detailValue =
    body?.detail ??
    body?.message ??
    body?.error ??
    bodyText ??
    `HTTP ${response.status}`;

  const detail =
    typeof detailValue === 'string'
      ? detailValue
      : JSON.stringify(detailValue, null, 2);

  throw new Error(`Query OLAP gagal: ${detail}`);
}

  return body;
}

// =====================================================
// 6. YEAR FILTER
// =====================================================

function findMember(row) {

  if (!row || typeof row !== 'object') {
    return null;
  }

  for (const value of Object.values(row)) {

    if (
      value &&
      typeof value === 'object' &&
      typeof value.uniqueName === 'string'
    ) {
      return value;
    }

  }

  return null;
}

async function getYears(force = false) {

  const cacheIsValid =
    cachedYears !== null &&
    Date.now() - cachedYearsAt < YEAR_CACHE_MS;

  if (!force && cacheIsValid) {
    return cachedYears;
  }

  const result = await callMondrian(mdx.years, 'detailed');

  const rows = Array.isArray(result.rows) ? result.rows : [];

  cachedYears = rows
    .map((row) => {

      const member = findMember(row);

      if (!member) {
        return null;
      }

      return {
        label: String(member.caption ?? member.value ?? ''),
        uniqueName: member.uniqueName
      };

    })
    .filter((item) => item && item.label && item.uniqueName);

  cachedYearsAt = Date.now();

  return cachedYears;
}

// =====================================================
// 7. APPLY YEAR FILTER TO MDX
// =====================================================


a
async function addYearSlicer(query, selectedYear) {
  // Semua Tahun: gunakan query asli.
  if (!selectedYear) {
    return query;
  }

  // Ambil tahun yang tersedia di OLAP.
  const years = await getYears();

  // Validasi tahun yang dipilih.
  const allowedYear = years.find(
    (item) => item.uniqueName === selectedYear
  );

  if (!allowedYear) {
    const error = new Error(
      'Tahun tidak tersedia atau tidak memiliki transaksi. Silakan pilih tahun lain.'
    );

    error.status = 400;
    throw error;
  }

  // Khusus Trend:
  // Filter tahun dan kuartal langsung pada ROWS,
  // agar tidak konflik dengan hierarchy pada WHERE.
  if (query === mdx.trend) {
    const trendMembers = `
      NON EMPTY Hierarchize(
        Union(
          {${allowedYear.uniqueName}},
          ${allowedYear.uniqueName}.Children
        )
      ) ON ROWS
    `;

    return query.replace(
      /NON EMPTY\s+Hierarchize\([\s\S]*?\)\s+ON ROWS/i,
      trendMembers.trim()
    );
  }

  // Query lainnya menggunakan WHERE.
  // Tidak menggunakan Subselect.
  return query.replace(
    /FROM\s+\[Purchasing\]\s*$/i,
    `FROM [Purchasing]\nWHERE (${allowedYear.uniqueName})`
  );
}



// =====================================================
// 8. HEALTH CHECK
// =====================================================

app.get('/api/health', async (_req, res) => {

  try {

    const headers = MONDRIAN_API_TOKEN
      ? { Authorization: `Bearer ${MONDRIAN_API_TOKEN}` }
      : {};

    const response = await fetch(MONDRIAN_API_URL, { headers });

    if (!response.ok) {
      throw new Error(`eMondrian HTTP ${response.status}`);
    }

    res.json({
      ok: true,
      status: 'connected',
      mondrianApi: MONDRIAN_API_URL,
      catalog: MONDRIAN_CATALOG,
      message: 'eMondrian berhasil terhubung.'
    });

  } catch (error) {

    res.status(503).json({
      ok: false,
      status: 'disconnected',
      mondrianApi: MONDRIAN_API_URL,
      catalog: MONDRIAN_CATALOG,
      message: error.message
    });

  }

});

// =====================================================
// 9. AVAILABLE YEARS API
// =====================================================

app.get('/api/dashboard/years', async (_req, res) => {

  try {

    const years = await getYears(true);

    res.json({
      years,
      total: years.length
    });

  } catch (error) {

    res.status(502).json({
      error: error.message
    });

  }

});

// =====================================================
// 10. MAIN DASHBOARD API
// =====================================================

app.get('/api/dashboard', async (req, res) => {

  try {

    const selectedYear = String(req.query.year || '');

    const years = await getYears();

    if (
      selectedYear &&
      !years.some((item) => item.uniqueName === selectedYear)
    ) {

      return res.status(400).json({
        error: 'Tahun tidak tersedia atau tidak memiliki transaksi.'
      });

    }

    const queries = await Promise.all([

      addYearSlicer(mdx.summary, selectedYear),
      addYearSlicer(mdx.trend, selectedYear),
      addYearSlicer(mdx.vendors, selectedYear),
      addYearSlicer(mdx.rejection, selectedYear),
      addYearSlicer(mdx.shipping, selectedYear),
      addYearSlicer(mdx.geography, selectedYear)

    ]);

    const [
      summary,
      trend,
      vendors,
      rejection,
      shipping,
      geography
    ] = await Promise.all(

      queries.map((query) => callMondrian(query, 'plain'))

    );

    res.json({

      years,

      selectedYear: selectedYear || null,

      summary,
      trend,
      vendors,
      rejection,
      shipping,
      geography,

      refreshedAt: new Date().toISOString()

    });

  } catch (error) {

    res.status(error.status || 502).json({
      error: error.message
    });

  }

});

// =====================================================
// 11. FRONTEND FALLBACK
// =====================================================

app.get(/.*/, (_req, res) => {

  res.sendFile(
    path.join(__dirname, 'public', 'index.html')
  );

});

// =====================================================
// 12. START SERVER
// =====================================================

app.listen(PORT, () => {

  console.log('');
  console.log('======================================');
  console.log('       PURCHASING OLAP DASHBOARD');
  console.log('======================================');
  console.log(`Dashboard : http://localhost:${PORT}`);
  console.log(`OLAP API  : ${MONDRIAN_API_URL}`);
  console.log(`Catalog   : ${MONDRIAN_CATALOG}`);
  console.log('Status    : Server starting...');
  console.log('======================================');
  console.log('');

});
