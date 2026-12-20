<div align="center">

# 📊 AdventureWorks Purchasing — Data Warehouse & BI

**Proyek Akhir Data Warehouse & Business Intelligence — Kelompok 3**  
*Domain Proses Bisnis: Pembelian (Purchasing) | Rilis `v1.0`*

![Status](https://img.shields.io/badge/Release-v1.0-brightgreen?style=flat-square)
![Domain](https://img.shields.io/badge/Domain-Purchasing-blue?style=flat-square)
![Database](https://img.shields.io/badge/Database-PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)
![ETL](https://img.shields.io/badge/ETL-Pentaho%20PDI-CC2927?style=flat-square)
![OLAP](https://img.shields.io/badge/OLAP-eMondrian%20%7C%20JPivot%20Tomcat%209-orange?style=flat-square)
![Web App](https://img.shields.io/badge/Dashboard-Node.js%20%2B%20Chart.js-339933?style=flat-square&logo=node.js&logoColor=white)
![Container](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

</div>

---

## 📑 Daftar Isi

1. [Tentang Proyek](#-tentang-proyek)
2. [Arsitektur Sistem](#-arsitektur-sistem)
3. [Fitur Utama](#-fitur-utama)
4. [Struktur Direktori](#-struktur-direktori)
5. [Prasyarat Instalasi](#-prasyarat-instalasi)
6. [Panduan Instalasi dari Nol](#-panduan-instalasi-dari-nol)
7. [Cara Menjalankan Aplikasi](#-cara-menjalankan-aplikasi)
8. [Akses Laman Aplikasi](#-akses-laman-aplikasi)
9. [Cara Mematikan Layanan](#-cara-mematikan-layanan)
10. [Keamanan & Daftar Periksa Validasi](#-keamanan--daftar-periksa-validasi)
11. [Pemecahan Masalah (Troubleshooting)](#-pemecahan-masalah-troubleshooting)
12. [Dokumentasi Progres (Pekan 09–14)](#-dokumentasi-progres-pekan-0914)
13. [Tim Pengembang](#-tim-pengembang)

---

## 🎯 Tentang Proyek

Repositori ini berisi seluruh artefak perancangan, implementasi *Data Warehouse*, *pipeline* ETL, pemodelan kubus OLAP multidimensi, hingga aplikasi web *Business Intelligence* untuk menganalisis proses bisnis **Pembelian (*Purchasing*)** pada dataset **AdventureWorks**.

Aplikasi analitik yang dihasilkan mengintegrasikan tiga tampilan utama—**Dashboard**, **Analysis**, dan **OLAP View**—dalam satu navigasi satu klik agar pemangku kepentingan dapat memantau KPI pembelian, mengevaluasi performa vendor/produk/metode pengiriman, hingga melakukan analisis *drill-down* berbasis MDX.

---

## 🏗️ Arsitektur Sistem

```text
+-----------------------+      +-----------------------+      +-------------------------+
|  AdventureWorks OLTP  | ---> |  Pentaho PDI (Spoon/  | ---> |  PostgreSQL DW          |
|  (Sumber Pembelian)   |      |  Kitchen)             |      |  (Star Schema + SCD2)   |
+-----------------------+      +-----------------------+      +------------+------------+
                                                                           |
                                    +--------------------------------------+--------------------------------------+
                                    |                                                                             |
                                    v                                                                             v
                       +-------------------------+                                                   +-------------------------+
                       |  Docker: eMondrian &    |                                                   |  Node.js + Express API  |
                       |  JPivot / Tomcat 9      | <-----------------------------------------------> |  (Query Berparameter,   |
                       |  (schema/Purchasing.xml)|                   MDX / Proxy                     |   User Baca-Saja)       |
                       +-------------------------+                                                   +------------+------------+
                                                                                                                  |
                                                                                                                  v
                                                                                                     +-------------------------+
                                                                                                     |  Web Browser (Port 3000)|
                                                                                                     |  • Dashboard (/)        |
                                                                                                     |  • Analysis (/analysis) |
                                                                                                     |  • OLAP View (/olap)    |
                                                                                                     +-------------------------+
```

---

## ✨ Fitur Utama

- **Star Schema & SCD Tipe 2:** Pemodelan fakta dan dimensi terstandarisasi (`dim_tanggal`, `dim_produk` dengan pelacakan riwayat biaya SCD Tipe 2, vendor, karyawan, metode pengiriman, dan geografi) serta penanganan baris *default* `-1` untuk nilai kosong (`NULL`).
- **Pipeline ETL Idempoten:** Alur ekstraksi, transformasi dimensi, dan pemuatan fakta terintegrasi di `job_utama.kjb` dan teruji dieksekusi dua kali berturut-turut melalui *Kitchen* dengan hasil rekonsiliasi konsisten.
- **Laman Dashboard (`/`):** Mengikuti *wireframe* Pekan 10, menjawab minimal 5 pertanyaan bisnis bernomor, dilengkapi **filter global**, *bar chart* mulai dari angka nol, grafik tren seluruh bulan, serta interaksi *cross-filter*.
- **Laman Analysis (`/analysis`):** Terbagi mengikuti dimensi pada `schema.xml`, memuat minimal 3 temuan utama dan 3 rekomendasi, angka narasi terikat atribut `data-v` (dinamis dari API tanpa nilai *hardcoded*), validasi arah kalimat menggunakan `data-expect`, serta **Catatan Data** dan fitur **Penjelajah**.
- **Laman OLAP View (`/olap`):** Terintegrasi dengan **eMondrian** dan **JPivot / Tomcat 9**, menyediakan editor MDX dan minimal 5 query (satu query per bagian *Analysis*) dengan tautan dua arah antara *Analysis* dan *OLAP View*.
- **Navigasi Satu Klik:** Berpindah antar **Dashboard**, **Analysis**, dan **OLAP View** cukup dengan satu klik dari laman mana pun.

---

## 📁 Struktur Direktori

```text
dw-kelompok-3/
├── docs/                                # Dokumentasi perencanaan & pemodelan
│   ├── mapping.md                       # Source-to-Target Mapping (STTM)
│   ├── strategi_scd.md                  # Strategi SCD (termasuk SCD Tipe 2)
│   └── load_sequence.md                 # Urutan pemuatan data ETL
├── etl/                                 # Artefak Pentaho Data Integration
│   ├── t01_ekstrak.ktr
│   ├── t02_dim_vendor.ktr
│   ├── t02_dim_karyawan.ktr
│   ├── t02_dim_produk.ktr               # Implementasi SCD Tipe 2
│   ├── t03_fact_purchasing.ktr
│   ├── job_utama.kjb
│   └── log_kitchen_job_utama.log
├── sql/                                 # Skrip DDL & referensi SQL DW
│   ├── ddl.sql
│   └── dim_tanggal_mysql.sql
├── olap/                                # Skema Mondrian & query MDX (Pekan 13)
│   ├── schema.xml                       # [sesuaikan nama file jika berbeda]
│   └── query.mdx                        # [sesuaikan nama file jika berbeda]
├── laporan/                             # Laporan progres mingguan (Pekan 09–14)
│   └── pekan-12.md ... pekan-14.md
├── Images/                              # Bukti tangkapan layar pengujian & profil data
└── purchasing-dashboard/                # Paket aplikasi web & layanan OLAP
    ├── emondrian-community/             # Layanan eMondrian (Docker Compose)
    │   ├── docker-compose.yml
    │   ├── datasources.xml
    │   ├── .env.example
    │   ├── setup.sh                     # Skrip setup (macOS/Linux)
    │   ├── windows-setup.ps1            # Skrip setup (Windows)
    │   └── schema/
    │       └── Purchasing.xml
    └── purchasing-dashboard-starter/    # Aplikasi Dashboard Node.js (Express + pg + Chart.js)
        ├── server.js
        ├── package.json
        ├── .env.example
        ├── .gitignore
        ├── query.mdx
        ├── api/
        │   └── routes.js                # Backend API berparameter
        ├── config/
        │   ├── dw_kelompok3_postgresql.sql
        │   ├── postgresql-preflight.sql
        │   ├── query.mdx
        │   └── emondrian/
        │       └── datasources-catalog-snippet.xml
        ├── sql/
        │   └── create_readonly_user.sql # Pembuatan user PostgreSQL baca-saja
        └── public/
            ├── index.html & app.js      # Laman Dashboard
            ├── analysis.html & analysis.js  # Laman Analysis
            ├── olap.html & olap.js      # Laman OLAP View
            └── styles.css
```

> **Catatan:** File kredensial sensitif seperti `.env`, `config.php`, dan `koneksi.json` **tidak boleh** di-commit ke GitHub dan wajib tercantum di dalam `.gitignore`.

---

## 💻 Prasyarat Instalasi

Pastikan perangkat lunak berikut sudah terpasang sebelum menjalankan proyek:

| Perangkat Lunak | Fungsi |
| :--- | :--- |
| **Git** | Mengunduh repositori dan mengelola tag rilis (`v1.0`) |
| **PostgreSQL** (mis. v14+) | Database *Data Warehouse* Purchasing |
| **Docker Desktop** | Menjalankan container **eMondrian** dan **JPivot / Tomcat 9** |
| **Node.js & npm** | Menjalankan server backend & antarmuka Dashboard (`port 3000`) |
| **Pentaho Data Integration (PDI)** | *(Opsional)* Hanya diperlukan jika ingin menjalankan ulang pipeline ETL dari sumber |

> Aplikasi web pada paket `purchasing-dashboard` **tidak menggunakan XAMPP**; seluruh layanan memakai **PostgreSQL**, **Docker Desktop**, dan **Node.js**.

---

## 🛠️ Panduan Instalasi dari Nol

Lakukan langkah ini **hanya satu kali** pada komputer baru.

### 1. Clone Repositori (Rilis `v1.0`)
```bash
git clone [https://github.com/Damarytf/dw-kelompok-3.git](https://github.com/Damarytf/dw-kelompok-3.git)
cd dw-kelompok-3
git checkout v1.0
```
*(Jika menggunakan arsip terpisah `purchasing-dashboard.zip`, ekstrak ke lokasi yang mudah diakses, misalnya `~/purchasing-dashboard` di macOS atau `C:\purchasing-dashboard` di Windows. Pastikan tidak ada folder ganda `purchasing-dashboard\purchasing-dashboard`.)*

### 2. Siapkan Database PostgreSQL & User Baca-Saja
1. Pastikan layanan **PostgreSQL** sudah aktif.
2. Buat database *Purchasing* Data Warehouse lalu impor file SQL dari folder `purchasing-dashboard-starter/`:
   - Cek kesiapan database menggunakan `config/postgresql-preflight.sql`.
   - Muat struktur dan data DW menggunakan `config/dw_kelompok3_postgresql.sql`.
3. Jalankan skrip `sql/create_readonly_user.sql` untuk membuat akun database **baca-saja (*read-only*)** bagi aplikasi web.
4. Uji hak akses user baca-saja dengan perintah `DELETE` dan pastikan database **menolak** perintah tersebut.

### 3. (Opsional) Jalankan Ulang Pipeline ETL via Pentaho Kitchen
Jika ingin membangun ulang isi *Data Warehouse* dari database sumber AdventureWorks:
1. Pastikan koneksi database pada file `.ktr`/`.kjb` di folder `etl/` sudah mengarah ke host lokal Anda.
2. Jalankan job utama `etl/job_utama.kjb` **dua kali berturut-turut** menggunakan *Kitchen*:
   ```bash
   # Sesuaikan path Kitchen dan repositori dengan komputer Anda
   <path-ke-pentaho>/kitchen.sh -file=<path-ke-repo>/etl/job_utama.kjb -level=Basic
   ```
   *(Di Windows, gunakan `Kitchen.bat`.)*
3. Periksa log dan jumlah baris untuk memastikan tidak ada duplikasi antara eksekusi pertama dan kedua.

### 4. Konfigurasi File `.env`
Salin contoh konfigurasi `.env.example` menjadi `.env` pada masing-masing folder layanan lalu sesuaikan kredensial lokal Anda (jangan bagikan password ke repositori):
- `emondrian-community/.env.example` → `.env`
- `purchasing-dashboard-starter/.env.example` → `.env`

### 5. Deploy Container eMondrian & JPivot (Tomcat 9)
1. Buka **Docker Desktop** dan tunggu hingga statusnya *Running*.
2. Masuk ke folder `emondrian-community/`, tinjau konfigurasi `datasources.xml` serta skema `schema/Purchasing.xml` (atau referensi `config/emondrian/datasources-catalog-snippet.xml`), lalu jalankan setup sesuai OS Anda:
   - **macOS / Linux:** jalankan `setup.sh` atau `docker compose up -d` (lihat detail di `emondrian-community/README.md`).
   - **Windows:** jalankan `windows-setup.ps1` atau `docker compose up -d` (lihat detail di `emondrian-community/README.md`).
3. Siapkan container **`jpivot-tomcat9`** (Tomcat 9 + JPivot) sesuai dokumentasi konfigurasi Tomcat/JPivot tim agar terhubung ke eMondrian dan skema `Purchasing.xml`.

### 6. Pasang Dependencies Node.js
```bash
cd purchasing-dashboard/purchasing-dashboard-starter
npm install
```

---

## ▶️ Cara Menjalankan Aplikasi

Setelah instalasi pertama selesai, jalankan keempat layanan secara berurutan setiap kali akan menggunakan atau mendemokan aplikasi.

### Di macOS

1. **Nyalakan PostgreSQL** *(pilih salah satu sesuai cara instalasi, jangan keduanya sekaligus)*:
   ```bash
   brew services start postgresql@14
   ```
   *(Atau buka **Postgres.app** dari folder `Applications`.)*

2. **Nyalakan eMondrian:**
   ```bash
   cd ~/purchasing-dashboard/emondrian-community
   docker compose start
   docker compose ps
   ```

3. **Nyalakan JPivot / Tomcat 9:**
   ```bash
   docker start jpivot-tomcat9
   ```

4. **Jalankan Dashboard (Node.js)** *(di jendela Terminal baru, biarkan tetap terbuka)*:
   ```bash
   cd ~/purchasing-dashboard/purchasing-dashboard-starter
   npm run dev
   ```

---

### Di Windows

1. **Nyalakan PostgreSQL:**
   Buka **Services** (`Win + R` → ketik `services.msc`) lalu pastikan layanan `postgresql` berstatus *Running*, atau jalankan via Command Prompt (*Administrator*):
   ```cmd
   net start postgresql-x64-14
   ```
   *(Sesuaikan angka versi dengan PostgreSQL yang terpasang.)*

2. **Nyalakan eMondrian** *(pastikan Docker Desktop sudah aktif)*:
   ```cmd
   cd /d "C:\path\ke\purchasing-dashboard\emondrian-community"
   docker compose start
   docker compose ps
   ```

3. **Nyalakan JPivot / Tomcat 9:**
   ```cmd
   docker start jpivot-tomcat9
   ```

4. **Jalankan Dashboard (Node.js)** *(di jendela Command Prompt / PowerShell baru, biarkan tetap terbuka)*:
   ```cmd
   cd /d "C:\path\ke\purchasing-dashboard\purchasing-dashboard-starter"
   npm run dev
   ```

> **Tanda aplikasi siap digunakan:** pada terminal Node.js akan tercetak alamat **Dashboard** dan **OLAP View**, serta status **`JPivot: configured`**.

---

## 🌐 Akses Laman Aplikasi

Setelah seluruh layanan berjalan, buka alamat berikut melalui *browser*:

| Laman | URL | Fungsi |
| :--- | :--- | :--- |
| **Dashboard** | http://localhost:3000 | Ringkasan KPI, visualisasi 5+ pertanyaan bisnis, filter global & *cross-filter* |
| **Analysis** | http://localhost:3000/analysis | Analisis berbasis dimensi (`data-v` & `data-expect`), temuan, rekomendasi, Catatan Data & Penjelajah |
| **OLAP View** | http://localhost:3000/olap | Editor MDX OLAP dan JPivot Workbench (Tomcat 9) |

---

## ⏹️ Cara Mematikan Layanan

Matikan seluruh layanan sesuai urutan berikut agar tidak merusak container atau volume data:

1. **Node.js Dashboard:** Tekan `Ctrl + C` (`Control + C` di macOS) pada terminal yang menjalankan `npm run dev`.
2. **JPivot / Tomcat 9:**
   ```bash
   docker stop jpivot-tomcat9
   ```
3. **eMondrian:**
   ```bash
   cd <path-ke-purchasing-dashboard>/emondrian-community
   docker compose stop
   ```
4. **PostgreSQL *(opsional)*:**
   - macOS (Homebrew): `brew services stop postgresql@14` *(atau pilih **Quit** pada Postgres.app)*.
   - Windows: hentikan service PostgreSQL lewat `services.msc` atau `net stop <nama-service-postgresql>`.

---

## 🔒 Keamanan & Daftar Periksa Validasi

Sebelum presentasi akhir, pastikan seluruh poin berikut terpenuhi:

- [ ] Seluruh query backend menggunakan **query berparameter** (*prepared statement*); *browser* tidak pernah mengirimkan SQL mentah.
- [ ] Aplikasi terhubung dengan **user database baca-saja (*read-only*)** dan sudah teruji ditolak saat perintah `DELETE`.
- [ ] File rahasia (`.env`, `config.php`, `koneksi.json`) sudah terdaftar di `.gitignore`.
- [ ] **Dashboard:** minimal 5 pertanyaan bisnis terjawab dan diberi nomor, filter global aktif, *bar chart* mulai dari nol, grafik tren menampilkan semua bulan.
- [ ] **Analysis:** bagian mengikuti dimensi `schema.xml`, minimal 3 temuan utama & 3 rekomendasi, semua angka narasi memakai `data-v` tanpa peringatan merah, ada Catatan Data & Penjelajah.
- [ ] **OLAP View:** berjalan di Tomcat 9 dengan skema Pekan 13, tersedia satu query per bagian *Analysis* (min. 5), serta tautan dua arah berfungsi.
- [ ] **Navigasi tiga laman** berfungsi satu klik dari laman mana pun.
- [ ] **Rekonsiliasi angka cocok per tahun:** `Dashboard = Analysis = OLAP View = SQL`.
- [ ] Repositori memiliki tag rilis **`v1.0`** dan latihan demo lengkap sudah dilakukan dengan catatan waktu.

---

## 🧰 Pemecahan Masalah (Troubleshooting)

| Kondisi / Kendala | Solusi |
| :--- | :--- |
| **`The system cannot find the path specified`** | Periksa apakah hasil ekstrak ZIP membuat folder bersarang ganda (`purchasing-dashboard\purchasing-dashboard`). Gunakan `dir` untuk memastikan lokasi `emondrian-community`. |
| **Dashboard tidak terbuka di `localhost:3000`** | Pastikan terminal `npm run dev` masih terbuka dan port `3000` tidak sedang dipakai aplikasi lain. |
| **JPivot tidak muncul di OLAP View** | Pastikan container `jpivot-tomcat9` aktif (`docker ps`) dan container `eMondrian` sudah berjalan terlebih dahulu. |
| **Data tidak terbaca / koneksi DB gagal** | Pastikan PostgreSQL aktif dan konfigurasi koneksi pada file `.env` sesuai (jangan bagikan password database). |
| **`docker compose start` gagal** | Perintah `start` hanya menyalakan container yang pernah dibuat. Untuk komputer baru, jalankan proses setup/deploy pertama kali terlebih dahulu. |
| **Container `jpivot-tomcat9` tidak ditemukan** | Container JPivot/Tomcat 9 belum pernah dibuat di komputer tersebut; siapkan container Tomcat 9 + JPivot terlebih dahulu sebelum menjalankan `docker start`. |

---

## 📚 Dokumentasi Progres (Pekan 09–14)

| Pekan | Fokus Pengerjaan |
| :---: | :--- |
| **Pekan 09** | Inisiasi tim, pemilihan domain *Purchasing*, 5 pertanyaan bisnis, profil data sumber, *Star Schema* v1, *Bus Matrix*, & daftar risiko awal |
| **Pekan 10** | *Star Schema* v2, `dim_tanggal` & `dim_produk` standar, STTM (`docs/mapping.md`), strategi SCD (`docs/strategi_scd.md`), urutan load, desain *cube*, *wireframe*, & uji koneksi Pentaho |
| **Pekan 11** | Implementasi `sql/ddl.sql`, tabel *staging*, pengisian `dim_tanggal`, uji *constraint* (PK, FK, CHECK), & kamus data |
| **Pekan 12** | Pipeline ETL Pentaho (`t01_ekstrak.ktr`, dimensi SCD2, `t03_fact_purchasing.ktr`, `job_utama.kjb`), eksekusi *Kitchen* 2x, & rekonsiliasi |
| **Pekan 13** | Skema OLAP (`schema.xml`), `DimensionUsage` waktu, *calculated member*, 5 query MDX, & pembuktian MDX vs SQL |
| **Pekan 14** | Integrasi Dashboard, Analysis (`data-v`/`data-expect`), OLAP View (Tomcat 9), bukti angka cocok per tahun, `README.md`, tag `v1.0`, & latihan demo |

---

## 👥 Tim Pengembang

**Kelompok 3 — Proses Bisnis Pembelian (*Purchasing*)**

| Nama | Peran |
| :--- | :--- |
| **Damar Randu Y.T.F** | Project Manager |
| **Arya Kusuma Negara** | Data Modeler |
| **Muhammad Zuna** | ETL Developer |
| **Muhammad Irsyadul Ibad** | OLAP Developer |
| **Ahmad Wildan Razaqi** | Dashboard Developer |

---

<div align="center">
  <sub>Dibuat untuk proyek Data Warehouse & Business Intelligence — Kelompok 3 (AdventureWorks Purchasing)</sub>
</div>
