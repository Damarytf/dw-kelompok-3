// API routes for dashboard, analysis, OLAP query runner, and SQL parity evidence.
// The browser submits only filters/query IDs; arbitrary SQL and MDX are never accepted.

export function registerApiRoutes(app, services) {
  const {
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
  } = services;

  function sendError(res, error, fallbackStatus = 502) {
    const status = Number.isInteger(error?.status) ? error.status : fallbackStatus;
    res.status(status).json({ error: error?.message || 'Terjadi kesalahan pada server.' });
  }

app.get('/api/health', async (_req, res) => {
  try {
    const result = await callMondrian('SELECT {[Measures].[Line Total]} ON COLUMNS FROM [Purchasing]');
    res.json({
      ok: true,
      status: 'connected',
      catalog: MONDRIAN_CATALOG,
      api: MONDRIAN_API_URL,
      databaseEvidenceConfigured: Boolean(pool),
      jpivotConfigured: Boolean(JPIVOT_URL),
      sampleResult: firstRow(result)
    });
  } catch (error) {
    res.status(503).json({ ok: false, status: 'disconnected', message: error.message });
  }
});

app.get('/api/site-config', (_req, res) => {
  res.json({ jpivotConfigured: Boolean(JPIVOT_URL), jpivotUrl: JPIVOT_URL || null });
});

app.get('/api/years', async (_req, res) => {
  try {
    const years = await getYears(true);
    res.json({ years, total: years.length });
  } catch (error) {
    sendError(res, error);
  }
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const selectedYear = String(req.query.year || '');
    await validateSelectedYear(selectedYear);

    const ids = ['q1-trend', 'q2-vendor', 'q3-rejection', 'q4-shipping', 'q5-geography'];
    const pairs = await Promise.all(ids.map(async (id) => {
      const definition = queryById.get(id);
      return [id, await runQueryDefinition(definition, selectedYear)];
    }));

    const summary = await callMondrian(await applyYear(`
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
    `, selectedYear));

    res.json({
      year: selectedYear || null,
      summary,
      questions: Object.fromEntries(pairs),
      refreshedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('[api/dashboard]', error.message);
    sendError(res, error);
  }
});

app.get('/api/analysis', async (req, res) => {
  try {
    const selectedYear = String(req.query.year || '');
    await validateSelectedYear(selectedYear);
    const ids = analysisQueryIds;
    const pairs = await Promise.all(ids.map(async (id) => {
      const definition = queryById.get(id);
      return [id, await runQueryDefinition(definition, selectedYear)];
    }));
    const data = Object.fromEntries(pairs);

    const total = getNumber(firstRow(await callMondrian(await applyYear(`
      SELECT {[Measures].[Line Total]} ON COLUMNS FROM [Purchasing]
    `, selectedYear))), 'Line Total');

    const vendorRow = firstRow(data['q2-vendor']);
    const rejectionRow = firstRow(data['q3-rejection']);
    const productRow = firstRow(data['a-product']);
    const employeeRow = firstRow(data['a-employee']);
    const shippingRow = firstRow(data['q4-shipping']);
    const geographyRow = firstRow(data['q5-geography']);
    const purchaseOrderRow = firstRow(data['a-purchase-order']);
    const trendRows = Array.isArray(data['q1-trend']?.rows) ? data['q1-trend'].rows : [];
    const topMonthRow = trendRows.reduce((best, row) => {
      const current = getNumber(row, 'Line Total');
      const bestValue = best ? getNumber(best, 'Line Total') : null;
      return current !== null && (bestValue === null || current > bestValue) ? row : best;
    }, null) || {};

    const vendorSpend = getNumber(vendorRow, 'Line Total');
    const findings = {
      totalPurchase: total,
      topMonth: { name: getRowMember(topMonthRow), value: getNumber(topMonthRow, 'Line Total') },
      topVendor: { name: getRowMember(vendorRow), value: vendorSpend, share: total && vendorSpend !== null ? vendorSpend / total : null },
      highestRejection: { name: getRowMember(rejectionRow), value: getNumber(rejectionRow, 'Rejection Rate') },
      topProduct: { name: getRowMember(productRow), value: getNumber(productRow, 'Line Total') },
      topEmployee: { name: getRowMember(employeeRow), value: getNumber(employeeRow, 'Line Total') },
      topShipping: { name: getRowMember(shippingRow), value: getNumber(shippingRow, 'Jumlah Purchase Order'), fulfillment: getNumber(shippingRow, 'Fulfillment Rate') },
      topGeography: { name: getRowMember(geographyRow), value: getNumber(geographyRow, 'Line Total') },
      topPurchaseOrder: { name: getRowMember(purchaseOrderRow), value: getNumber(purchaseOrderRow, 'Line Total') }
    };

    res.json({ year: selectedYear || null, data, findings, refreshedAt: new Date().toISOString() });
  } catch (error) {
    console.error('[api/analysis]', error.message);
    sendError(res, error);
  }
});

app.get('/api/olap/queries', (_req, res) => {
  const catalog = Object.values(queries).map(({ id, title, question, analysisSection }) => ({ id, title, question, analysisSection }));
  res.json({ queries: catalog, execution: 'Query hanya dapat dijalankan berdasarkan queryId yang telah ditentukan di backend.' });
});

app.get('/api/olap/run/:queryId', async (req, res) => {
  try {
    const definition = queryById.get(req.params.queryId);
    if (!definition) {
      const error = new Error('queryId tidak dikenal. Query bebas dari browser tidak diizinkan.');
      error.status = 404;
      throw error;
    }
    const selectedYear = String(req.query.year || '');
    await validateSelectedYear(selectedYear);
    const result = await runQueryDefinition(definition, selectedYear);
    res.json({ id: definition.id, title: definition.title, question: definition.question, result });
  } catch (error) {
    sendError(res, error);
  }
});

app.get('/api/sql/evidence', async (req, res) => {
  if (!pool) {
    return res.status(503).json({
      configured: false,
      message: 'DATABASE_URL belum diatur. Atur koneksi dengan user PostgreSQL baca-saja pada file .env.'
    });
  }

  try {
    const { number } = await validateSelectedYear(String(req.query.year || ''));
    if (!number) {
      const error = new Error('Pilih satu tahun untuk membuat bukti perbandingan SQL.');
      error.status = 400;
      throw error;
    }

    const [summary, vendor, product, employee, shipping, geography, month, rejection, purchaseOrder] = await Promise.all([
      pool.query(sqlEvidence.summary, [number]),
      pool.query(sqlEvidence.vendor, [number]),
      pool.query(sqlEvidence.product, [number]),
      pool.query(sqlEvidence.employee, [number]),
      pool.query(sqlEvidence.shipping, [number]),
      pool.query(sqlEvidence.geography, [number]),
      pool.query(sqlEvidence.month, [number]),
      pool.query(sqlEvidence.rejection, [number]),
      pool.query(sqlEvidence.purchaseOrder, [number])
    ]);

    res.json({
      configured: true,
      year: number,
      summary: summary.rows[0] || null,
      dimensions: {
        vendor: vendor.rows,
        product: product.rows,
        employee: employee.rows,
        shipping: shipping.rows,
        geography: geography.rows,
        month: month.rows,
        rejection: rejection.rows,
        purchaseOrder: purchaseOrder.rows
      },
      note: 'SQL dijalankan oleh backend menggunakan parameter $1. Browser tidak mengirim SQL.'
    });
  } catch (error) {
    console.error('[api/sql/evidence]', error.message);
    sendError(res, error);
  }
});


}
