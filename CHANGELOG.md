# Catatan Rilis CRUDWorks ERP

Daftar pembaruan fitur, peningkatan kenyamanan, dan perbaikan sistem **CRUDWorks ERP** yang ditulis ringkas untuk memudahkan pengguna memantau setiap perkembangan aplikasi.

---

## [1.8.23] - 2026-12-09

### Ditambahkan (Added)

- **Sampul PDF Surat Penawaran**: Sampul kini menampilkan logo CRUDWorks, judul **PROPOSAL PENAWARAN**, nama layanan, tujuan penawaran, serta identitas dan kontak kantor penerbit; rincian tetap dimulai di halaman berikutnya.
- **Panel Pratinjau Cepat (*Slide-Over Drawer*) di Faktur & Penawaran**: Mengklik baris pada daftar **Faktur** atau **Penawaran (SPH)** kini langsung membuka panel rincian di sisi kanan lengkap dengan daftar item, riwayat pembayaran, dan tombol aksi cepat (*PDF*, *Email*, *WhatsApp*, *Catat Bayar*, atau *Ubah*) tanpa kehilangan posisi tabel.
- **Hubungkan Akun COA Langsung dari Rekening Bank**: Menu **Rekening Bank** kini menyediakan pilihan **Akun COA** pada form tambah/ubah rekening serta menampilkan status koneksi COA langsung pada daftar rekening.

### Disempurnakan (Improved)

- **Dukungan Mode Gelap di Halaman Awal**: *Splash screen* dan halaman **Login** kini mendukung penuh tema gelap (*dark mode*) sehingga bebas dari kilatan layar putih saat refresh atau keluar aplikasi.
- **Splash Screen Progresif Saat Memuat & Masuk**: *Splash screen* kini menampilkan bilah progres bertahap saat inisialisasi aplikasi maupun saat pengguna berhasil login.
- **Pemerataan Loading Skeleton Tabel**: Memperluas animasi kerangka muat (*skeleton loader*) ke daftar **Pembayaran**, **Penawaran**, **Proyek**, **Timesheet**, dan **Pemeliharaan SLA**.

---

## [1.8.22] - 2026-12-08

### Ditambahkan (Added)

- **Peningkatan Taskbar & Start Menu Windows**: Kini pengguna dapat menggeser urutan tab di taskbar, menyematkan menu favorit pribadi di Start Menu, menutup tab dengan klik tengah, membuka menu klik kanan tab (*Buka Tab Terakhir*, *Simpan Workspace Tab*, *Tutup Tab Lainnya*), bernavigasi dengan keyboard di Start Menu, melihat mini-kalender dari jam taskbar, memantau badge notifikasi di *system tray*, serta mengaktifkan mode **Auto-Hide Taskbar**.
- **Filter Tersimpan di Alamat URL**: Filter pencarian, status, dan halaman di menu **Faktur**, **Pembayaran**, **Pengeluaran**, **Tiket**, **Penawaran (SPH)**, dan **Pelanggan** kini otomatis tersimpan di tautan URL agar mudah dibagikan dan tetap terjaga saat menekan tombol *Back*.

### Disempurnakan (Improved)

- **Tampilan Bersih & Tenang**: Menyelaraskan **Dashboard**, **Laba & Rugi**, **Laporan Keuangan**, **Neraca**, **Arus Kas**, **Perubahan Ekuitas**, menu dropdown mengambang, serta animasi muat awal (*skeleton*) tabel agar lebih ringkas, seragam, dan nyaman dibaca.
- **Fitur Tabel di Menu Pemantauan**: Mengaktifkan fitur pengurutan kolom, pencarian cepat, dan pengaturan kolom pada **Log Keamanan & Error Aplikasi** serta **Monitor Operasional**.

### Diperbaiki (Fixed)

- **Pengurutan Kolom Tabel**: Memperbaiki pengurutan kolom yang sebelumnya tidak merespons pada tabel **Faktur**, **Pembayaran**, **Penawaran**, **Kontrak**, dan **Timesheet**.
- **Karakter Teks & Ekspor PDF**: Memperbaiki tampilan tanda baca pada laporan akuntansi serta seluruh hasil ekspor PDF agar selalu tercetak rapi.
- **Navigasi & Jurnal Manual**: Memperbaiki tautan kartu **Tagihan Berulang Due** di *Monitor Operasional* agar langsung membuka **Tagihan Berulang**, serta memperbaiki tombol **Buat Jurnal Manual** di modul Akuntansi.

---

## [1.8.21] - 2026-12-04

### Ditambahkan (Added)

- **Kirim Email Massal (*Bulk Email*) di Faktur, Kuitansi, SPH & SPK**: Kini tersedia kotak centang pilih baris dan tombol **Kirim Email Massal** untuk mengirim banyak faktur, kuitansi pembayaran, surat penawaran, maupun kontrak/SPK sekaligus ke masing-masing klien beserta lampiran PDF dan opsi CC.
- **Peta Dampak Infrastruktur & Klien**: Menu baru di bawah **Operasional & Infrastruktur** untuk melihat keterhubungan server/cloud, domain SLA, proyek, dan klien yang terdampak saat ada pemeliharaan, lengkap dengan tombol **Info WA** cepat.
- **Paket Laporan Direksi Bulanan (*Board Pack PDF*)**: Menu baru di bawah **Laporan & Analisis** untuk merangkum omzet, kas masuk, beban operasional, piutang berjalan, portofolio proyek, dan status SLA/keamanan ke dalam 1 dokumen PDF siap cetak.
- **Skor Kesehatan Pelanggan & Mode Privasi Nominal**: Menampilkan skor kesehatan klien pada daftar **Pelanggan & Prospek**, serta tombol ikon mata di header untuk menyamarkan angka nominal keuangan saat presentasi atau *screen-share*.

### Disempurnakan (Improved)

- **Keandalan Pengiriman Email & Modal CC**: Memperkuat pengiriman lampiran PDF berukuran besar melalui SMTP, memastikan dialog CC Email selalu tampil di semua tombol kirim email, serta menyempurnakan pembaruan cache Service Worker di server produksi.
- **Keseragaman Pemilih Bulan & Jam serta Penguatan Keamanan**: Menyeragamkan komponen pemilih bulan dan jam di seluruh aplikasi, memisahkan *stylesheet* agar lebih ringan, serta menambah proteksi SSRF, keamanan cookie sesi, dan keamanan ekspor CSV.

---

## [1.8.20] - 2026-11-28

### Ditambahkan (Added)

- **Monitor Operasional & Keandalan Terpadu**: Menu baru di bawah **Sistem & Pengaturan** yang menyatukan 5 panel pemantauan penting dalam satu layar:
  - **Kesehatan Sistem**: Memantau status database, kapasitas penyimpanan, dan jadwal tagihan berulang yang jatuh tempo.
  - **Sesi Aktif & Perangkat**: Melihat daftar akun staf yang sedang masuk beserta perangkatnya, lengkap dengan tombol cabut akses jarak jauh.
  - **Watchdog Uptime & SSL Klien**: Memantau apakah situs atau aplikasi klien aktif serta memberi peringatan sebelum sertifikat SSL berakhir.
  - **Pantauan Pengiriman Gagal**: Merangkum email, webhook, atau proses deploy yang gagal beserta tombol kirim ulang.
  - **Penjaga Integritas Keuangan**: Memindai kesesuaian faktur lunas, pembayaran masuk, dan pencatatan jurnal secara otomatis.
- **Kalender Operasional Layar Penuh**: Tampilan kalender terpadu untuk melihat jadwal jatuh tempo faktur, termin proyek, tagihan berulang, dan perpanjangan domain/SLA tanpa perlu menggulir halaman.
- **Tampilan Split-View di Tiket & Surat Penawaran (SPH)**: Mode layar belah (daftar di kiri, pratinjau detail & tombol aksi di kanan) untuk mempercepat peninjauan dan tindak lanjut harian.

### Disempurnakan (Improved)

- **Notifikasi Proaktif di Header**: Lonceng notifikasi kini otomatis menampilkan peringatan penting ketika ada error sistem, domain/SSL klien bermasalah, pengiriman gagal, atau selisih transaksi keuangan.
- **Penyempurnaan Dark Mode & Ringkasan Log Keamanan**: Memperbaiki kontras badge pada **Jejak Audit**, tombol dan rincian item di **Split-View**, serta memastikan angka kartu ringkasan pada **Log Keamanan & Error Aplikasi** tampil akurat.

---

## [1.8.19] - 2026-11-28

### Ditambahkan (Added)

- **Menu Log Keamanan & Error Aplikasi**: Menu baru di bawah **Sistem & Pengaturan** untuk memantau catatan error sistem, percobaan masuk mencurigakan (*brute force*), dan penolakan akses keamanan secara terpusat, lengkap dengan filter, pencarian, detail teknis, serta tombol tandai selesai.

### Disempurnakan (Improved)

- **Penguatan Keamanan Berlapis (Portal, Aset & API)**: Menambahkan pembatasan percobaan gagal login per alamat IP pada Portal Klien, perlindungan folder unggahan agar tidak dapat menjalankan skrip, penerapan header keamanan *Content-Security-Policy* (CSP), serta penyaringan pesan error agar detail teknis internal tidak tampil ke pengguna.

---

## [1.8.18] - 2026-11-28

### Ditambahkan (Added)

- **Pustaka Template SPH, SPK & Klausul Dinamis**: Menu baru di **Pengaturan → Template SPH & SPK** untuk menyimpan template naskah penawaran dan kontrak dengan editor bertab, toolbar pemformatan teks, variabel dinamis (`{{nama_perusahaan}}`, `{{nilai_kontrak}}`, `{{tanggal_mulai}}`, dll.), serta pratinjau langsung. Template yang ditandai *Default* otomatis terisi saat membuat SPH atau SPK baru.
- **Badge Jumlah Antrean pada Menu Navigasi**: Menu **Tagihan & Faktur** dan **Tiket & Support** kini menampilkan angka penanda jumlah bukti transfer atau tiket yang menunggu tindakan langsung di sidebar dan Start Menu.

### Disempurnakan (Improved)

- **Cetak PDF Lebih Andal, Offline-Ready & Mendukung Format Teks**: Komponen pembuat PDF kini di-host secara lokal sehingga lebih cepat dan tetap berfungsi saat offline, mendukung format teks tebal/miring serta bullet rapi di SPH, SPK, dan BAST, serta menampilkan nama perusahaan otomatis di samping logo kustom berbentuk ikon.
- **Optimasi & Kestabilan Sistem**: Memecah modul inti aplikasi agar pemuatan halaman lebih ringan dan memperbaiki kompatibilitas query Dashboard di server produksi.

---

## [1.8.17] - 2026-11-27

### Ditambahkan (Added)

- **Logo Kustom Perusahaan untuk Seluruh Laporan PDF & Email**: Pengguna kini dapat mengunggah logo perusahaan sendiri (atau mengembalikan ke logo default) melalui **Pengaturan → Profil Instansi**, yang otomatis diterapkan pada kop PDF Faktur, Kuitansi, Surat Penawaran (SPH), Kontrak/SPK, BAST, serta Laporan Keuangan.
- **Widget Saldo Kas/Rekening & Penawaran Menunggu Keputusan di Dashboard**: Menambahkan ringkasan saldo kas dan rekening bank aktif beserta daftar Surat Penawaran berstatus terkirim lengkap dengan lama hari menunggu dan tombol cepat **Follow-up WhatsApp**.

### Disempurnakan (Improved)

- **Tata Letak Dashboard Berbasis Prioritas & Data Aktif**: Seksi pada Dashboard diurutkan ulang berdasarkan prioritas pemantauan harian, dan kartu maupun widget yang belum memiliki data otomatis disembunyikan agar halaman tetap bersih dan fokus.

---

## [1.8.16] - 2026-11-27

### Disempurnakan (Improved)

- **Identitas Logo & Ikon Aplikasi Baru**: Pembaruan desain logo dan ikon aplikasi (`icon-192` & `icon-512`) dengan nuansa warna yang lebih segar dan modern.
- **Tampilan Halaman Login Lebih Rapi & Informatif**: Penataan ulang indikator status layanan dan keterangan versi, serta tambahan deteksi tombol Caps Lock saat mengetik kata sandi agar proses masuk lebih nyaman.
- **Keamanan Login & Perlindungan Akses API**: Pesan kesalahan saat gagal masuk kini diseragamkan untuk melindungi privasi akun pengguna, disertai pembatasan akses lintas domain agar hanya origin resmi aplikasi yang diizinkan.

---

## [1.8.15] - 2026-11-27

### Ditambahkan (Added)

- **Menu Riwayat Pengiriman Email**: Menu baru untuk memantau status pengiriman email Faktur, Surat Penawaran (SPH), Kuitansi Pembayaran, dan uji coba server email, lengkap dengan pencarian, filter status/jenis dokumen, serta detail kendala bila pengiriman gagal.
- **Kirim Email Kuitansi Pembayaran & Aksi Cepat di Faktur**: Pembayaran Masuk kini dapat mengirim kuitansi resmi langsung ke email pelanggan, dan daftar Tagihan & Faktur memiliki tombol **Kirim via Email** langsung dari menu aksi tabel.
- **Tambah, Edit & Hapus Termin Proyek**: Pengelolaan Daftar Termin Proyek kini mendukung penambahan termin satuan, pengubahan nama/porsi/nominal/tanggal target, serta penghapusan termin yang belum ditagihkan.

### Disempurnakan (Improved)

- **Lampiran PDF Otomatis & Logo Perusahaan pada Email**: Pengiriman email Surat Penawaran, Faktur Tagihan, dan Kuitansi Pembayaran kini otomatis melampirkan dokumen PDF resmi serta menampilkan logo perusahaan di bagian atas email. Khusus email penawaran, nominal harga tidak ditampilkan di isi email agar pelanggan meninjau rincian lengkap langsung dari PDF terlampir.
- **Tampilan Dokumen PDF Lebih Ringkas**: Faktur Tagihan, Kuitansi Pembayaran, dan Laporan Keuangan tidak lagi menampilkan kolom paraf manual, sedangkan PDF Surat Penawaran hanya menampilkan ruang tanda tangan calon pelanggan dengan keterangan penerbitan resmi sistem.
- **Nama Layanan Otomatis pada PDF Faktur**: Faktur yang tidak terhubung ke proyek kini menampilkan nama layanan atau item yang ditagihkan, bukan lagi label umum.
- **Diagram Timeline Penawaran dalam Satuan Minggu**: Jadwal pengerjaan pada Surat Penawaran menggunakan satuan **Minggu** secara default.
- **Ringkasan Laporan Arus Kas**: Aktivitas Operasional, Investasi, dan Pendanaan pada Laporan Arus Kas tampil ringkas per kelompok akun transaksi, dengan tombol beralih ke mode Rincian Jurnal bila dibutuhkan.

---

## [1.8.14] - 2026-11-26

### Ditambahkan (Added)

- **Checklist Kesiapan Serah Terima Proyek (Go-Live Checklist)**: Pemeriksaan otomatis dan manual pada modul Proyek untuk memastikan URL produksi online, sertifikat SSL aktif, kredensial tersimpan di Brankas, tugas selesai, serta SPK dan BAST sudah ditandatangani sebelum serah terima ke klien.

---

## [1.8.13] - 2026-11-25

### Ditambahkan (Added)

- **Peta Alur Aplikasi 3D Interaktif**: Menu baru untuk melihat alur kerja bisnis secara menyeluruh (mulai dari prospek pelanggan, penawaran, kontrak, proyek, penagihan, hingga laporan keuangan) dalam tampilan 3D yang bisa diputar, diperbesar, difilter per bagian, dan dilengkapi simulasi alur otomatis.

---

## [1.8.11] - 2026-11-25

### Ditambahkan (Added)

- **Suite Akuntansi & Laporan Keuangan Lengkap**:
  - **Master Bagan Akun (COA)** beserta pemetaan otomatis akun kas/bank pada setiap rekening penerima di menu Pengaturan.
  - **Jurnal Umum & Buku Besar** yang tercatat otomatis setiap kali faktur terbit, pembayaran diterima, atau pengeluaran dicatat, lengkap dengan fitur pencarian, filter tanggal, serta buat jurnal manual.
  - **Laporan Keuangan Standar**: **Neraca Saldo**, **Laba Rugi Berbasis Akun**, **Laporan Arus Kas**, **Laporan Perubahan Ekuitas**, dan **Neraca Keuangan (Format T)** dengan total aktiva dan pasiva yang sejajar rapi.
  - **Tutup Buku Periode**: Mengunci transaksi pada bulan yang sudah selesai diaudit dan membuat jurnal penutup secara otomatis.
  - **Pratinjau PDF Minimalis & Ekspor CSV**: Seluruh laporan keuangan kini mendukung pratinjau PDF sebelum diunduh dengan tata letak hitam-putih bersih, judul rata tengah, dan seluruh angka rata kanan.

---

## [1.8.0] - 2026-11-25

### Ditambahkan (Added)

- **Panel GitOps & Deploy Proyek**: Memantau commit terakhir, status folder proyek, serta menjalankan pembaruan kode aplikasi langsung dari halaman Manajemen Proyek.
- **Kirim Faktur & Surat Penawaran Langsung via Email**: Mendukung pengiriman faktur dan penawaran resmi langsung ke email pelanggan melalui pengaturan server email perusahaan.
- **Pembayaran Online Otomatis (QRIS & Virtual Account)**: Pelanggan dapat membayar tagihan secara online melalui halaman faktur publik dan status tagihan otomatis berubah menjadi lunas setelah pembayaran terkonfirmasi.
- **Rekonsiliasi Mutasi Bank**: Impor mutasi rekening bank (CSV) dan pencocokan otomatis dengan data faktur, pembayaran masuk, maupun pengeluaran.
- **Rekap Pajak PPN & PPh 23**: Pencatatan PPN Masukan serta PPh 23 pada pengeluaran operasional dan rekapitulasi pajak tahunan siap ekspor.
- **Pusat Notifikasi & Integrasi Eksternal**: Lonceng notifikasi aktivitas terbaru di bagian atas layar, serta manajemen API Key dan Webhook di menu Pengaturan.

### Peningkatan (Changed)

- **Menu Pengaturan Sistem Lebih Rapi**: Tampilan 2 kolom dengan navigasi di sisi kiri, tombol edit langsung pada daftar rekening bank, dan pemisahan tab template pesan WhatsApp agar lebih mudah dioperasikan.
- **Edit Tagihan Berulang**: Kini jadwal tagihan berulang dapat diubah sewaktu-waktu, termasuk tanggal berakhir dan status aktif/jeda.

---

## [1.7.96] - 2026-11-24

### Keamanan (Security)

- **Autentikasi Dua Faktor (2FA) & Manajemen Sesi Perangkat**: Menambahkan perlindungan login menggunakan aplikasi Authenticator (kode 6 digit) serta daftar perangkat yang sedang login agar pengguna dapat keluar dari perangkat lain kapan saja.

### Peningkatan (Changed)

- **Tampilan Profil Akun & Keamanan**: Pembaruan antarmuka profil menjadi 3 tab ringkas (*Profil*, *Password*, *Keamanan*) lengkap dengan tombol intip kata sandi dan salin kunci 2FA sekali klik.

---

## [1.7.42] - 2026-11-21

### Ditambahkan (Added)

- **Kontrak Kerja & SPK Digital**: Pembuatan dokumen kontrak kerja otomatis dari surat penawaran, lengkap dengan fitur tanda tangan digital langsung oleh pelanggan di Portal Klien.
- **Saldo Deposit Klien & Pengingat Domain**: Pengelolaan saldo titipan (deposit) pelanggan yang bisa digunakan untuk memotong tagihan faktur, serta pengingat perpanjangan domain dan SSL via WhatsApp.
- **Knowledge Base & Target SLA Tiket**: Pusat panduan/FAQ untuk pelanggan serta penanda waktu target penanganan pada setiap tiket gangguan.

---

## [1.7.41] - 2026-11-20

### Ditambahkan (Added)

- **Kemudahan Portal Klien**:
  - Pelanggan dapat langsung mengunggah bukti transfer, menandatangani surat penawaran secara digital, dan mengunduh kuitansi resmi PDF dari dalam portal.
  - Admin dapat membagikan akses kredensial tertentu secara aman ke portal klien dengan fitur sembunyikan kata sandi otomatis.
  - Menampilkan daftar pembaruan rilis proyek terbaru dan banner pengingat otomatis untuk dokumen yang menunggu persetujuan atau faktur mendekati jatuh tempo.

---

## [1.7.40] - 2026-11-20

### Ditambahkan (Added)

- **Tindak Lanjut Tiket Sekali Klik**: Tim teknis dapat langsung mengubah laporan tiket pelanggan menjadi tugas kerja di papan Kanban proyek atau menjadi faktur tagihan tambahan.
- **Notifikasi Lonceng Admin**: Pemberitahuan otomatis untuk tiket baru dan dokumen BAST yang baru ditandatangani oleh pelanggan.

---

## [1.7.39] - 2026-11-20

### Peningkatan (Changed)

- **Percakapan Tiket Bergaya Email & Lampiran Gambar**: Tampilan diskusi tiket dibuat lebih rapi seperti utas email, dilengkapi editor teks lengkap dan dukungan unggah maupun tempel gambar tangkapan layar secara langsung.

---

## [1.7.36] - 2026-11-20

### Ditambahkan (Added)

- **Portal Klien Mandiri (Aplikasi Web)**: Pelanggan kini memiliki portal khusus yang dapat diakses dengan akun masing-masing dan bisa dipasang ke layar utama ponsel/komputer untuk memantau progres proyek, mengesahkan BAST digital, memeriksa faktur, dan mengirim tiket bantuan.
