# Purchasing Data Warehouse — Rubric Update

Paket ini memperbarui starter dashboard agar struktur aplikasi lebih dekat dengan rubrik Tugas Pekan 14: tiga laman, endpoint backend, query yang ditentukan di server, filter tahun, Analysis yang memakai angka dari OLAP, katalog query OLAP, dan pembanding SQL PostgreSQL.

## Status penting sebelum presentasi

| Persyaratan | Status pada paket ini |
|---|---|
| Backend/API terpisah di folder `api/` | Disiapkan melalui `api/routes.js` |
| Browser tidak mengirim SQL/MDX bebas | Diterapkan; browser hanya mengirim filter tahun dan `queryId` yang diizinkan |
| Query SQL berparameter | Disiapkan pada endpoint `/api/sql/evidence` dengan placeholder `$1` |
| User PostgreSQL baca-saja | Disediakan script `sql/create_readonly_user.sql`; harus dijalankan dan diverifikasi di database lokal |
| `config.php`, `koneksi.json`, `.env` di `.gitignore` | Sudah dimasukkan ke `.gitignore` |
| Dashboard minimal 5 pertanyaan dan filter tahun | Disiapkan Q1–Q5 |
| Bar chart mulai dari nol dan tren bulan | Opsi sumbu nol dan semua tick bulan diatur di Chart.js; hasil MDX tetap perlu diuji di cube lokal |
| Analysis mengikuti dimensi schema | Disiapkan: Tanggal, Vendor, Produk, Employee, Ship Method, Geography, Purchase Order |
| Minimal 3 temuan dan 3 rekomendasi | Disiapkan secara dinamis dari hasil cube |
| Narasi menggunakan `data-v` dan arah menggunakan `data-expect` | Disiapkan pada `public/analysis.html` |
| Catatan data dan penjelajah | Catatan data di Analysis; tautan dua arah ke katalog query |
| OLAP View pada Tomcat 9 dengan JPivot | **Belum selesai.** Laman disiapkan dan dapat menampilkan iframe jika `JPIVOT_URL` diisi, tetapi paket lokal eMondrian REST API bukan bukti bahwa aplikasi JPivot sudah terpasang di Tomcat 9. Deploy Tomcat 9 + Mondrian + JPivot sesuai instruksi dosen masih wajib. |
| Satu query per bagian Analysis, minimal 5 | 8 query terdaftar di backend |
| Navigasi tiga laman | Dashboard, Analysis, dan OLAP View tersedia dari setiap laman |
| Dashboard = Analysis = OLAP = SQL per tahun | Mekanisme pembanding disiapkan; harus diverifikasi setelah eMondrian dan PostgreSQL lokal berjalan |
| README dari nol dan tag v1.0 | README disediakan; tag Git tetap perlu dibuat pada repository lokal |
| Latihan demo dengan waktu dicatat | Belum dapat dilakukan dari paket; harus dijalankan dan dicatat oleh kelompok |

## 1. Prasyarat

- Node.js 20 atau lebih baru.
- PostgreSQL berisi tabel `fact_purchasing`, `dim_tanggal`, `dim_vendor`, `dim_produk`, `dim_karyawan`, `dim_ship_method`, dan `dim_geography`.
- eMondrian Community aktif dan catalog `Purchasing` bisa dijalankan melalui REST API.
- Untuk memenuhi rubrik OLAP secara literal: Tomcat 9, Mondrian dan JPivot harus dideploy terpisah sesuai konfigurasi dari dosen.

## 2. Pasang paket website

Dari Terminal, masuk ke folder project:

```bash
cd ~/purchasing-dashboard/purchasing-dashboard-starter
```

Salin file dari paket update ini ke project yang sedang dipakai. Setelah mengganti `package.json`, `server.js`, folder `api/`, dan isi `public/`, jalankan:

```bash
npm install
```

Salin `.env.example` menjadi `.env`, lalu atur:

```env
PORT=3000
MONDRIAN_API_URL=http://localhost/api/v1
MONDRIAN_CATALOG=Purchasing
MONDRIAN_API_TOKEN=
DATABASE_URL=postgresql://purchasing_reader:PASSWORD@localhost:5432/postgres
JPIVOT_URL=
```

Jangan masukkan password asli ke Git atau mengirimkannya melalui chat.

## 3. Buat user PostgreSQL baca-saja

Jalankan `sql/create_readonly_user.sql` sebagai administrator pada database `postgres`. Setelah role dibuat, set password secara interaktif:

```bash
psql -d postgres
```

Di prompt `psql`:

```sql
\password purchasing_reader
```

Kemudian uji login dengan akun `purchasing_reader`. Uji operasi tulis dengan transaksi uji yang harus ditolak:

```sql
DELETE FROM public.fact_purchasing WHERE 1 = 0;
```

Hasil yang diharapkan adalah `permission denied`. Jangan gunakan akun `postgres` sebagai user aplikasi dashboard.

Gunakan juga `purchasing_reader` untuk koneksi datasource eMondrian, dengan memperbarui variabel `EMONDRIAN_SRC_PURCHASING_USER` dan password-nya pada file `.env` eMondrian. Dengan demikian query OLAP juga membaca database memakai role baca-saja.

## 4. Jalankan dashboard

Pastikan Docker/eMondrian aktif. Di folder website:

```bash
npm run dev
```

Buka tiga laman berikut:

- Dashboard: `http://localhost:3000/`
- Analysis: `http://localhost:3000/analysis`
- OLAP View: `http://localhost:3000/olap`

API yang tersedia:

- `GET /api/health`
- `GET /api/years`
- `GET /api/dashboard?year=...`
- `GET /api/analysis?year=...`
- `GET /api/olap/queries`
- `GET /api/olap/run/:queryId?year=...`
- `GET /api/sql/evidence?year=...`

Browser tidak mengirim SQL atau MDX. Endpoint OLAP hanya menerima `queryId` yang sudah ditentukan di backend.

## 5. Konfigurasi Tomcat 9 + JPivot

Rubrik meminta Mondrian + JPivot di Tomcat 9. Paket ini menyediakan area JPivot pada laman OLAP View, tetapi tidak menginstal Tomcat atau aplikasi JPivot secara otomatis. Setelah aplikasi JPivot kelompok dideploy pada Tomcat 9 dan diuji, isi `JPIVOT_URL` dengan URL konteks JPivot yang benar. Contoh alamat tidak diberikan secara tetap karena bergantung pada nama WAR/context dan konfigurasi kelompok.

Catatan: eMondrian REST API yang dipakai dashboard saat ini dapat menjalankan MDX, tetapi tidak otomatis sama dengan requirement tampilan JPivot pada Tomcat 9.

## 6. Pemeriksaan bukti angka

Pilih satu tahun di halaman Analysis. Jika `DATABASE_URL` sudah memakai akun baca-saja, tabel bukti akan membandingkan anggota dan ukuran utama OLAP dengan hasil SQL langsung per dimensi. Status `Cocok` hanya diberikan ketika label dan nilai teratas sama dalam toleransi kecil. Status `Periksa` berarti hasil harus ditelusuri, bukan disembunyikan.

Untuk pengesahan tugas, simpan juga query SQL dan screenshot hasil query yang sama di JPivot/Tomcat 9. Pembanding otomatis tidak menggantikan dokumentasi bukti yang diminta dosen.

## 7. Tag rilis dan demo

Setelah semua pengujian lulus pada komputer kelompok:

```bash
git add .
git commit -m "Prepare Purchasing Data Warehouse v1.0"
git tag -a v1.0 -m "Purchasing Data Warehouse v1.0"
git tag --list
```

Latihan demo harus dilakukan oleh kelompok. Catat tanggal, waktu mulai/selesai, filter tahun yang diuji, hasil angka pembanding, serta error yang ditemukan dan diselesaikan. Jangan menandai checklist demo selesai sebelum latihan benar-benar dilakukan.

## 8. Catatan pengujian

Sebelum presentasi, uji setiap tahun yang ditampilkan pada dropdown, bukan hanya `Semua Tahun`. Untuk setiap tahun, pastikan KPI Dashboard, temuan Analysis, hasil query OLAP, dan SQL pembanding menunjukkan angka yang sama. File ini belum dapat mengklaim hasil runtime tersebut karena database dan Tomcat milik kelompok berjalan di komputer lokal.
