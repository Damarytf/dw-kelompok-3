# Laporan Progres Pekan [14]

Kelompok      : 3

Proses bisnis : Pembelian

Status        : Hijau, Kuning, Merah

## 1. Target dan capaian
| Target pekan ini | Status | Bukti (tautan file, commit, tangkapan layar) |
|---|---|---|
| Backend di `dashboard/api/` dengan query berparameter, user baca-saja (teruji ditolak saat `DELETE`), `config.php` & `koneksi.json` masuk `.gitignore`, serta endpoint untuk laman Analysis dan penjelajah. | Hijau | [Link Dashboard](https://purchasing-olap-dashboard-cf3qg8rre-dwo5.vercel.app/?year=%5BOrder+Date.Kalender%5D.%5B2012%5D), [Link Jpivot](https://jpivot-production.up.railway.app/jpivot/) |
| Laman Dashboard sesuai wireframe pekan 10: minimal 5 pertanyaan bisnis terjawab dan diberi label nomor, ada filter global, bar chart mulai dari nol, tren menampilkan semua bulan, serta cross-filter | Hijau | [Tampilan Dashboard 1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Tampilan%20Dashboard%201.png), [Tampilan Dashboard 2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Tampilan%20Dashboard%202.png) |
| Laman Analysis dengan bagian mengikuti dimensi `schema.xml` kelompok, minimal 3 temuan utama & 3 rekomendasi, angka narasi memakai `data-v` (tanpa peringatan merah), kalimat bergantung arah memakai `data-expect`, serta ada Catatan data dan penjelajah. | Hijau | [Tampilan Laman Analysis]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Laman%20Analysis.png](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Laman%20Analysis.png)   |
| Laman OLAP view (Mondrian + JPivot di Tomcat 9 dengan schema pekan 13): satu query untuk setiap bagian Analysis (minimal 5) dan tautan dua arah antara Analysis dan OLAP view. | Kuning | [Tampilan OLAP 1]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%201.png](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%201.png), [Tampilan OLAP 2]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%202.png)](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%202.png), [Tampilan OLAP 3]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%203.png)](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%203.png) |
|Navigasi tiga laman (Dashboard, Analysis, OLAP view) berfungsi sehingga dari laman mana pun dua laman lain bisa dibuka dengan satu klik. | Hijau | [Tampilan Navigasi](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Tampilan%20Navigasi.png) |
| Bukti angka cocok: untuk setiap bagian, satu angka dari Dashboard/Analysis, angka yang sama di OLAP view, dan hasil SQL pembanding dibandingkan per tahun. | Hijau | [Tampilan Dashboard dan Analysis Tahun 2012](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Tampilan%20Dashboard%20dan%20View%20Tahun%202012.jpeg), [Tampilan Dashbord dan Analysis Tahun 2013](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Tampilan%20View%20Dashboard%20dan%20Analysis%20Tahun%202013.jpeg) |
|README dengan langkah menjalankan seluruh proyek dari nol (termasuk Tomcat 9), tag rilis `v1.0`, dan latihan demo lengkap sekali dengan waktu dicatat. | Hijau | [Readme](https://github.com/Damarytf/dw-kelompok-3/blob/main/README.md) |

## 2. Kendala pengerjaan

| No. | Masalah Teknis | Solusi yang Dicoba |
| :---: | :--- | :--- |
| 1 | Penyesuaian struktur skrip DDL SQL untuk pembuatan tabel Data Warehouse (*Fact* & *Dimension*) serta penyusunan visualisasi *Star Schema* agar dapat diimpor ke Draw.io. | Memanfaatkan fitur *Advanced SQL Import* di Draw.io untuk menggenerasi skema relasi secara otomatis berdasarkan skrip DDL SQL. |
| 2 | Jumlah *size* data AdventureWorks yang melebihi batas minimal (*size* > 40 MB). | Mengubah ukuran minimal *size* dari 40 MB ke 1000 MB. |

## 3. Kendala tim

* Tidak ada kendala berarti dalam komunikasi maupun pembagian kerja tim; seluruh anggota berkoordinasi dengan baik sesuai peran masing-masing.

## 4. Keputusan yang butuh persetujuan sponsor

## 5. Kontribusi anggota

| Nama | Peran | Yang dikerjakan pekan ini | Bukti commit |
| :--- | :--- | :--- | :--- |
| Damar Randu Y.T.F | Project Manager | Mengoordinasikan penyelesaian seluruh target Pekan 14, menyusun bukti kecocokan angka per tahun (Dashboard/Analysis = OLAP view = SQL), memperbarui `README.md` (langkah dari nol termasuk Tomcat) & membuat tag rilis `v1.0`, serta memimpin latihan demo lengkap sekali dan mencatat waktunya | [Link Dashboard](https://purchasing-olap-dashboard-cf3qg8rre-dwo5.vercel.app/?year=%5BOrder+Date.Kalender%5D.%5B2012%5D), [Link Jpivot](https://jpivot-production.up.railway.app/jpivot/), [Readme](https://github.com/Damarytf/dw-kelompok-3/blob/main/README.md) |
| Arya Kusuma Negara | Data Modeler | Menyelaraskan pembagian bagian laman Analysis mengikuti dimensi `schema.xml`, merumuskan minimal 3 temuan utama & 3 rekomendasi, menyusun Catatan data & penjelajah, serta menyiapkan query SQL pembanding per tahun | [Tampilan Laman Analysis](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Laman%20Analysis.png), [Tampilan OLAP 1]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%201.png](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%201.png), [Tampilan OLAP 2]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%202.png)](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%202.png), [Tampilan OLAP 3]([https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%203.png)](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/OLAP%20View%203.png)   |
| Muhammad Zuna | ETL Developer | Menyiapkan user database baca-saja dan menguji penolakan saat `DELETE`, memastikan `config.php` dan `koneksi.json` masuk `.gitignore`, serta membantu verifikasi hasil SQL pembanding | [Link Jpivot](https://jpivot-production.up.railway.app/jpivot/) |
| Muhammad Irsyadul Ibad | OLAP Developer | Menjalankan Mondrian + JPivot di Tomcat 9 menggunakan schema pekan 13, menyiapkan minimal 5 query MDX (satu query per bagian Analysis), dan menghubungkan tautan dua arah dengan laman Analysis |[Link Jpivot](https://jpivot-production.up.railway.app/jpivot/) |
| Ahmad Wildan Razaqi | Dashboard Developer | Membangun backend di `dashboard/api/` (query berparameter, endpoint Analysis & penjelajah), membuat laman Dashboard sesuai wireframe pekan 10 (min. 5 pertanyaan bisnis bernomor, filter global, bar chart mulai dari nol, tren semua bulan, cross-filter bila ada), menyusun narasi `data-v` & `data-expect` di Analysis, serta mengintegrasikan navigasi satu klik antar tiga laman |  [Link Dashboard](https://purchasing-olap-dashboard-cf3qg8rre-dwo5.vercel.app/?year=%5BOrder+Date.Kalender%5D.%5B2012%5D) |
