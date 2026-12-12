# Laporan Progres Pekan [13]

Kelompok      : 3

Proses bisnis : Pembelian

Status        : Hijau, Kuning, Merah

## 1. Target dan capaian
| Target pekan ini | Status | Bukti (tautan file, commit, tangkapan layar) |
|---|---|---|
| Penyusunan olap/schema.xml sesuai desain cube pekan 10; memastikan tidak ada elemen merah di Schema Workbench. | Hijau | [schemaxml](https://github.com/Damarytf/dw-kelompok-3/blob/main/olap/schema.xml) |
| Konfigurasi Dimensi Waktu melalui DimensionUsage di tingkat Schema (bukan di dalam cube) & urutan bulan yang benar. | Hijau | [Konfigurasi Dimensi Waktu](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Konfigurasi%20Dimensi%20Waktu.jpeg) |
|Pembuatan minimal satu calculated member (misalnya margin persen atau harga rata-rata). | Hijau | [calculated member 1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/calculated%20member%201.jpeg), [calculated member 2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/calculated%20member%202.jpeg) |
|Penulisan minimal 5 query MDX di olap/query.mdx, masing-masing diberi nomor pertanyaan bisnis yang dijawab. | Hijau | [query mdx1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%231.jpeg), [query mdx2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%232.jpeg), [query mdx3](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%233.jpeg), [query mdx4](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%234.jpeg), [query mdx5](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%235.jpeg) |
|Pembuktian kesesuaian MDX dan SQL: tangkapan layar hasil MDX + SQL pembanding untuk tiap query, serta penjelasan selisih jika ada. | Hijau | [query MDX dan SQL 1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%201.png) ,[query MDX Dan SQL 2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%202.png), [query MDX dan SQL 3](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%203.png), [query MDX dan SQL 4](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%204.png), [query MDX dan SQL 5](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%205.png) |
|Penyusunan laporan laporan/pekan-14.md untuk Steering Review pekan 14, termasuk pertanyaan bisnis yang belum bisa dijawab cube (jika ada). | Kuning | [Link Laporan](https://github.com/Damarytf/dw-kelompok-3/blob/main/laporan/pekan-13.md)|

## 2. Kendala pengerjaan

| No. | Masalah Teknis | Solusi yang Dicoba |
| :---: | :--- | :--- |
| 1 | Penyesuaian struktur skrip DDL SQL untuk pembuatan tabel Data Warehouse (*Fact* & *Dimension*) serta penyusunan visualisasi *Star Schema* agar dapat diimpor ke Draw.io. | Memanfaatkan fitur *Advanced SQL Import* di Draw.io untuk menggenerasi skema relasi secara otomatis berdasarkan skrip DDL SQL. |
| 2 | Jumlah *size* data AdventureWorks yang melebihi batas minimal (*size* > 40 MB). | Mengubah ukuran minimal *size* dari 40 MB ke 1000 MB. |

## 3. Kendala tim

* Tidak ada kendala berarti dalam komunikasi maupun pembagian kerja tim; seluruh anggota berkoordinasi dengan baik sesuai peran masing-masing.

## 4. Keputusan yang butuh persetujuan sponsor

## 5. Rencana pekan depan (Isi masih template)

| Target | Penanggung jawab |
|---|---|
| Pembuatan etl/t01_ekstrak.ktr & Salin tabel sumber ke staging (validasi jumlah baris). | Muhammad Zuna |
| Transformasi tiap dimensi (.ktr per dimensi, aturan NULL sesuai dokumen mapping | Muhammad Zuna |
| Desain & Implementasi SCD Tipe 2 (contoh dim_produk dari riwayat biaya dengan versi ganda) | Arya Kusuma Negara & Muhammad Zuna |
| Transformasi fakta & Database lookup ke setiap dimensi dengan nilai default -1 | Muhammad Zuna |
| Proses rekonsiliasi & analisis hasil query rekonsiliasi setelah job dijalankan dua kali berturut-turut. | Ibad |
| Menyusun Laporan Pekan 12 menggunakan templat laporan progres (termasuk permintaan perubahan jika ada) untuk *Steering Review* pekan 12 |Damar Randu Y.T.F. |

### 6. Kontribusi anggota

| Nama | Peran | Yang dikerjakan pekan ini | Bukti commit |
| :--- | :--- | :--- | :--- |
| Damar Randu Y.T.F | Project Manager | Mengoordinasikan penyelesaian seluruh tugas Pekan 13, menghimpun bukti pengujian MDX vs SQL serta log/dokumentasi tim, dan menyusun laporan `laporan/pekan-14.md` untuk *Steering Review* Pekan 14 (termasuk rekap pertanyaan bisnis yang belum terjawab *cube*) | [Link Laporan](https://github.com/Damarytf/dw-kelompok-3/blob/main/laporan/pekan-13.md) |
| Arya Kusuma Negara | Data Modeler | Menyelaraskan struktur dimensi, fakta, dan desain *cube* dari pekan sebelumnya agar sesuai dengan definisi skema serta konfigurasi Dimensi Waktu (`DimensionUsage` di tingkat *Schema*) | [schemaxml](https://github.com/Damarytf/dw-kelompok-3/blob/main/olap/schema.xml) |
| Muhammad Zuna | ETL Developer | Mendukung verifikasi dan pengecekan konsistensi data di *Data Warehouse* apabila ditemukan selisih antara hasil query MDX dan query SQL pembanding | [query mdx1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%231.jpeg), [query mdx2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%232.jpeg), [query mdx3](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%233.jpeg), [query mdx4](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%234.jpeg), [query mdx5](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/query%20mdx%20%235.jpeg) |
| Muhammad Irsyadul Ibad | OLAP Developer | Menyusun `olap/schema.xml` bebas elemen merah di Schema Workbench, mengonfigurasi Dimensi Waktu melalui `DimensionUsage` di tingkat *Schema* dengan urutan bulan yang benar, membuat *calculated member*, menulis minimal 5 query MDX di `olap/query.mdx` bernomor pertanyaan bisnis, serta menyiapkan bukti perbandingan MDX vs SQL dan penjelasan selisihnya | [query MDX dan SQL 1](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%201.png) ,[query MDX Dan SQL 2](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%202.png), [query MDX dan SQL 3](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%203.png), [query MDX dan SQL 4](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%204.png), [query MDX dan SQL 5](https://github.com/Damarytf/dw-kelompok-3/blob/main/Images/Query%20SQL%20dan%20MDX%205.png) |
| Ahmad Wildan Razaqi | Dashboard Developer | Membantu merumuskan pertanyaan bisnis, menyelaraskan *calculated member* dan metrik analitik agar siap dipakai untuk visualisasi/laporan, serta meninjau pertanyaan bisnis yang belum dapat dijawab *cube* | - |

