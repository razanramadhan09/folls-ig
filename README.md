# Folls — Cek Followers & Following Instagram dari Arsip ZIP

Website **100% client-side** untuk mengecek hubungan followers dan following Instagram langsung dari file ekspor resmi Meta (`.zip`, folder hasil ekstrak, `.json`, atau `.html`) — tanpa login, tanpa password, dan tanpa mengirim data ke server eksternal.

## 5 Kategori Terpisah (Tanpa Dobel)

- **Unfollow Kamu**: Akun yang sebelumnya tercatat follow kamu lalu berhenti follow *(akun yang hanya ganti username otomatis dikecualikan)*.
- **Akun Nonaktif**: Akun yang nonaktif, terhapus, atau memblokir *(deteksi otomatis dari 2 snapshot atau dipindah 1 klik lewat tombol Pindah ke Nonaktif)*.
- **Gapernah Follow**: Akun selebgram, brand, atau kenalan yang kamu follow tapi tidak pernah follow kamu *(sudah bersih dari Unfollow Kamu & Akun Nonaktif)*.
- **Ga Kamu Follback**: Akun yang sudah follow kamu, tapi belum kamu follow balik.
- **Mutualan**: Akun yang saling follow.

## Fitur Lainnya

- **Streaming ZIP64 & Multi-Part ZIP** (`@zip.js/zip.js`): Membaca arsip Instagram besar tanpa memuat seluruh ZIP ke RAM, plus fallback pilih/drag folder hasil ekstrak.
- **Riwayat Snapshot Kompak + Backup/Restore JSON**: Menyimpan riwayat secara lokal di browser dan dapat dicadangkan ke file `.json`.
- **Tandai Dicek, Pencarian, Sorting & Export CSV**: Tandai akun yang sudah dicek, cari `@username`, salin daftar, atau ekspor ke `.csv`.
- **Dark & Light Mode**: Tampilan responsif untuk desktop dan mobile.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:5173/` di browser.

## Pengujian & Build Produksi

```bash
npm test       # Menjalankan unit test Vitest (20 tests)
npm run build  # Build produksi ke folder dist/
```
