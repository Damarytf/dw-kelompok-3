-- Jalankan di pgAdmin / Query Tool pada database dw_kelompok3.
-- Tujuan: memastikan tabel dan kolom yang dipakai schema Mondrian benar-benar tersedia.

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'fact_purchasing', 'dim_tanggal', 'dim_vendor', 'dim_produk',
    'dim_karyawan', 'dim_ship_method', 'dim_geography'
  )
ORDER BY table_name;

SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'fact_purchasing' AND column_name IN (
      'po_id', 'po_detail_id', 'sk_tanggal', 'sk_karyawan', 'sk_produk',
      'sk_vendor', 'sk_ship_method', 'sk_geography', 'qty_order',
      'qty_diterima', 'qty_ditolak', 'qty_masuk_stok', 'harga_satuan', 'total_harga_baris'
    ))
    OR (table_name = 'dim_geography' AND column_name IN ('sk_geography', 'kota', 'provinsi', 'negara'))
    OR (table_name = 'dim_ship_method' AND column_name IN ('sk_ship_method', 'nama_metode_kirim', 'biaya_dasar', 'tarif_per_unit'))
    OR (table_name = 'dim_tanggal' AND column_name IN ('tanggal_key', 'tahun', 'kuartal', 'bulan', 'tanggal'))
    OR (table_name = 'dim_vendor' AND column_name IN ('sk_vendor', 'nama_vendor', 'peringkat_kredit', 'status_aktif'))
    OR (table_name = 'dim_produk' AND column_name IN ('sk_produk', 'nama_produk', 'subkategori', 'kategori'))
    OR (table_name = 'dim_karyawan' AND column_name IN ('sk_karyawan', 'nama_lengkap', 'jabatan'))
  )
ORDER BY table_name, column_name;

-- Hitung isi tabel. Nilai harus lebih dari nol untuk tabel fakta dan dimensi utama.
SELECT 'fact_purchasing' AS table_name, COUNT(*) AS row_count FROM fact_purchasing
UNION ALL SELECT 'dim_tanggal', COUNT(*) FROM dim_tanggal
UNION ALL SELECT 'dim_vendor', COUNT(*) FROM dim_vendor
UNION ALL SELECT 'dim_produk', COUNT(*) FROM dim_produk
UNION ALL SELECT 'dim_karyawan', COUNT(*) FROM dim_karyawan
UNION ALL SELECT 'dim_ship_method', COUNT(*) FROM dim_ship_method
UNION ALL SELECT 'dim_geography', COUNT(*) FROM dim_geography;
