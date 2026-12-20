# Purchasing Analysis Dashboard — Kelompok 3

Starter project untuk membuat dashboard pembelian dari cube Mondrian `Purchasing` menggunakan:

- PostgreSQL sebagai database data warehouse.
- eMondrian Community sebagai layanan Mondrian/MDX lokal.
- REST API JSON eMondrian untuk menjalankan MDX.
- Node.js + Express sebagai backend website.
- HTML, CSS, JavaScript, dan Chart.js sebagai frontend.

> Catatan penting: project ini adalah kerangka awal yang sudah disiapkan dari `schema.xml` dan lima pertanyaan bisnis pada `query.mdx`. Belum dapat diuji end-to-end karena alamat PostgreSQL, katalog eMondrian, dan database yang sedang berjalan belum tersedia di lingkungan pembuatan file. Nilai dashboard tidak diisi angka contoh; sebelum OLAP tersambung, KPI akan tetap tampil sebagai tanda pisah.

## 1. Periksa database PostgreSQL terlebih dahulu

File `dw_kelompok3.sql` yang Anda unggah adalah dump phpMyAdmin dari MariaDB 10.4.32. File `ddl.sql` dan `dim_tanggal_mysql.sql` juga berformat MySQL/MariaDB. Jangan langsung menjalankan dump MySQL tersebut di PostgreSQL karena sintaks dan beberapa tipe datanya berbeda.

Jika database `dw_kelompok3` di PostgreSQL Anda sudah berisi tabel dan data, lewati proses import dan langsung jalankan pemeriksaan berikut:

1. Buka pgAdmin.
2. Pilih database `dw_kelompok3`.
3. Buka **Query Tool**.
4. Buka file `config/postgresql-preflight.sql`, jalankan seluruh isinya.
5. Pastikan query pertama menampilkan 7 tabel inti: `fact_purchasing`, `dim_tanggal`, `dim_vendor`, `dim_produk`, `dim_karyawan`, `dim_ship_method`, dan `dim_geography`.
6. Pastikan hasil hitung baris untuk `fact_purchasing` dan dimensi tidak nol.

Nama kolom yang dipakai schema Mondrian harus cocok dengan versi dump `dw_kelompok3.sql`, khususnya:

- `dim_geography.provinsi` dan `dim_geography.negara`.
- `dim_ship_method.biaya_dasar`.
- `fact_purchasing.total_harga_baris`, `qty_order`, `qty_diterima`, dan `qty_ditolak`.

`ddl.sql` yang terpisah memiliki beberapa nama berbeda (`nama_provinsi`, `nama_negara`, `tarif_dasar`). Untuk cube yang sekarang, ikuti struktur yang cocok dengan `schema.xml`, bukan mencampur dua versi struktur tersebut.

Jika tabel belum ada di PostgreSQL, jangan import file mentah MySQL tersebut. Saya sertakan hasil konversi awal khusus untuk tujuh tabel inti OLAP di `config/dw_kelompok3_postgresql.sql` (tabel staging ETL tidak disertakan karena cube `Purchasing` tidak membacanya).

Untuk menggunakan file konversi itu:

1. Buat database PostgreSQL kosong bernama `dw_kelompok3`.
2. Di pgAdmin, pilih database kosong tersebut lalu buka **Query Tool**.
3. Buka file `config/dw_kelompok3_postgresql.sql`, jalankan, dan tunggu sampai selesai.
4. Jalankan `config/postgresql-preflight.sql` untuk memeriksa tabel dan jumlah baris.

File konversi dibuat dari dump MariaDB yang Anda unggah, tetapi belum bisa saya eksekusi pada server PostgreSQL Anda dari sini. Jadi jalankan hanya pada database kosong/baru, jangan pada database yang sudah berisi tabel dengan nama sama. Jika PostgreSQL menampilkan error, kirim teks atau screenshot error-nya agar saya perbaiki berdasarkan pesan sebenarnya.

## 2. Siapkan eMondrian Community secara lokal

eMondrian Community menyediakan server OLAP, OLAP Client untuk mencoba MDX, Schema Editor, dan Catalog Editor. Dokumentasi REST JSON menyebut API ini tersedia sejak Community release `2026.11.20`.

1. Install Docker Desktop dan Git di komputer Anda.
2. Buka Terminal (macOS/Linux) atau PowerShell (Windows).
3. Clone project resmi eMondrian Community:

   ```bash
   git clone https://github.com/eMondrian/emondrian-community.git
   cd emondrian-community
   ```

4. Jalankan setup sesuai OS:

   **Windows PowerShell**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\windows-setup.ps1
   ```

   **Linux**
   ```bash
   ./setup.sh
   ```
   Jika PostgreSQL berada di komputer host Linux, tambahkan konfigurasi berikut di bawah service `eMondrian` pada `docker-compose.yml` milik eMondrian agar container dapat mengenali `host.docker.internal`:
   ```yaml
   extra_hosts:
     - "host.docker.internal:host-gateway"
   ```

   **macOS**

   Install Docker Desktop for Mac terlebih dahulu. Dokumentasi instalasi eMondrian saat ini secara eksplisit mencantumkan Windows dan Linux; macOS tidak tercantum sebagai platform setup-script resmi. Karena itu, bila setup shell gagal di Mac, jangan mengubah file konfigurasi secara acak—kirim screenshot error Terminal agar langkah Docker Compose dapat disesuaikan.

5. Jika port 80 sedang dipakai, salin `.env.example` menjadi `.env`, lalu atur `EMONDRIAN_PORT=8081` di `.env` (pertahankan konfigurasi lain dari `.env.example`).
6. Setelah container berjalan, buka:
   - `http://localhost/` (atau `http://localhost:8081/` jika port 8081 dipilih)
   - `http://localhost/client/` (OLAP Client)
   - `http://localhost/api/v1` (informasi REST API)

## 3. Daftarkan PostgreSQL dan cube Purchasing di eMondrian

1. Di folder `emondrian-community`, salin file `config/emondrian/schema/Purchasing.xml` dari starter project ini ke folder `schema/` milik eMondrian.
2. Buka `datasources.xml` di folder utama eMondrian.
3. Cari elemen `<Catalogs>` yang sudah ada. Tambahkan isi dari `config/emondrian/datasources-catalog-snippet.xml` sebagai satu elemen anak di dalam `<Catalogs>`. Jangan menghapus katalog FoodMart atau OnTime.
4. Ganti `GANTI_DENGAN_PASSWORD_POSTGRES` dengan password user PostgreSQL Anda.
5. Pastikan alamat JDBC menunjuk ke database PostgreSQL yang benar:

   ```text
   jdbc:postgresql://host.docker.internal:5432/dw_kelompok3
   ```

   `host.docker.internal` digunakan saat PostgreSQL berjalan di komputer host dan eMondrian berjalan di Docker. Jika PostgreSQL juga berjalan di container, host harus diganti dengan nama service database pada jaringan Docker tersebut.
6. Simpan file, lalu restart eMondrian:

   ```bash
   docker compose restart eMondrian
   ```

7. Buka `http://localhost/client/`, pilih catalog **Purchasing**, lalu jalankan query Q1–Q5 dari `config/query.mdx` satu per satu. Pastikan cube `Purchasing` tampil dan query mengembalikan data.

> eMondrian Community memulai instalasi lokal dengan autentikasi nonaktif menurut quickstart-nya. Pertahankan layanan hanya untuk localhost/jaringan tepercaya; jangan mempublikasikannya ke internet. Jika autentikasi diaktifkan, isi `MONDRIAN_API_TOKEN` di `.env` website dengan token server-side yang sesuai.

## 4. Jalankan website dashboard

1. Ekstrak folder `purchasing-dashboard-starter`.
2. Buka Terminal/PowerShell di folder tersebut.
3. Install dependency:

   ```bash
   npm install
   ```

4. Salin `.env.example` menjadi `.env`.
5. Jika eMondrian menggunakan port 8081, ubah:

   ```env
   MONDRIAN_API_URL=http://localhost:8081/api/v1
   ```

6. Pastikan nama catalog di `MONDRIAN_CATALOG` sama persis dengan `name` dalam elemen `<Catalog>` di `datasources.xml`. Starter project menggunakan `Purchasing`.
7. Jalankan backend dan website:

   ```bash
   npm start
   ```

8. Buka `http://localhost:3000`.

## 5. Fitur dashboard yang disiapkan

Dashboard menjalankan MDX dari cube `Purchasing` dan menampilkan:

| Bagian | Isi | Sumber |
|---|---|---|
| KPI | Total nilai pembelian, jumlah PO, fulfillment rate, rejection rate | Measure pada schema |
| Tren | Nilai pembelian per tahun/kuartal | Q1 |
| Vendor | Top 10 vendor berdasarkan Line Total | Q2 |
| Rejection | Top 10 vendor dengan Rejection Rate tertinggi | Q3 |
| Pengiriman | Jumlah PO per metode pengiriman | Q4 |
| Geografi | Nilai pembelian negara dan provinsi | Q5 |
| Filter | Filter tahun untuk seluruh query | Dimensi Order Date |

Rumus rasio mengikuti calculated member di schema yang dikirim:

- `Fulfillment Rate = Received Qty / Order Qty`.
- `Rejection Rate = Rejected Qty / Received Qty`.

## 6. Jika dashboard belum menampilkan data

Periksa berurutan:

1. PostgreSQL aktif dan database berisi 7 tabel inti.
2. eMondrian aktif dan bisa membuka `http://localhost/client/`.
3. Catalog `Purchasing` muncul pada OLAP Client.
4. Q1–Q5 dapat dijalankan di OLAP Client.
5. `MONDRIAN_API_URL` pada `.env` mengarah ke `/api/v1` di port yang benar.
6. `MONDRIAN_CATALOG` sama persis dengan nama catalog di `datasources.xml`.
7. Jalankan ulang `npm start` setelah mengubah `.env`.

Jika ada error, kirim screenshot layar browser dan pesan error Terminal. Jangan kirim password PostgreSQL atau token akses.
