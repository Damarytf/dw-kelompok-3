# Laporan Progres Pekan [14]

Kelompok      : 3

Proses bisnis : Pembelian

Status        : Hijau, Kuning, Merah

## 1. Target dan capaian
| Target pekan ini | Status | Bukti (tautan file, commit, tangkapan layar) |
|---|---|---|
| Backend di `dashboard/api/` dengan query berparameter, user baca-saja (teruji ditolak saat `DELETE`), `config.php` & `koneksi.json` masuk `.gitignore`, serta endpoint untuk laman Analysis dan penjelajah. | Hijau |  |
| Laman Dashboard sesuai wireframe pekan 10: minimal 5 pertanyaan bisnis terjawab dan diberi label nomor, ada filter global, bar chart mulai dari nol, tren menampilkan semua bulan, serta cross-filter | Hijau |  |
| Laman Analysis dengan bagian mengikuti dimensi `schema.xml` kelompok, minimal 3 temuan utama & 3 rekomendasi, angka narasi memakai `data-v` (tanpa peringatan merah), kalimat bergantung arah memakai `data-expect`, serta ada Catatan data dan penjelajah. | Hijau |  |
| Laman OLAP view (Mondrian + JPivot di Tomcat 9 dengan schema pekan 13): satu query untuk setiap bagian Analysis (minimal 5) dan tautan dua arah antara Analysis dan OLAP view. | Kuning | |
|Navigasi tiga laman (Dashboard, Analysis, OLAP view) berfungsi sehingga dari laman mana pun dua laman lain bisa dibuka dengan satu klik. | Hijau | |
| Bukti angka cocok: untuk setiap bagian, satu angka dari Dashboard/Analysis, angka yang sama di OLAP view, dan hasil SQL pembanding dibandingkan per tahun. | Hijau | |
| Bukti angka cocok: untuk setiap bagian, satu angka dari Dashboard/Analysis, angka yang sama di OLAP view, dan hasil SQL pembanding dibandingkan per tahun. | Hijau | |
|README dengan langkah menjalankan seluruh proyek dari nol (termasuk Tomcat 9), tag rilis `v1.0`, dan latihan demo lengkap sekali dengan waktu dicatat. | Hijau | |

## 2. Kendala pengerjaan

| No. | Masalah Teknis | Solusi yang Dicoba |
| :---: | :--- | :--- |
| 1 | Penyesuaian struktur skrip DDL SQL untuk pembuatan tabel Data Warehouse (*Fact* & *Dimension*) serta penyusunan visualisasi *Star Schema* agar dapat diimpor ke Draw.io. | Memanfaatkan fitur *Advanced SQL Import* di Draw.io untuk menggenerasi skema relasi secara otomatis berdasarkan skrip DDL SQL. |
| 2 | Jumlah *size* data AdventureWorks yang melebihi batas minimal (*size* > 40 MB). | Mengubah ukuran minimal *size* dari 40 MB ke 1000 MB. |

## 3. Kendala tim

* Tidak ada kendala berarti dalam komunikasi maupun pembagian kerja tim; seluruh anggota berkoordinasi dengan baik sesuai peran masing-masing.

## 4. Keputusan yang butuh persetujuan sponsor
