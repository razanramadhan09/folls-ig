# PRD — Instagram Followers & Relationship Analyzer (100% Client-Side)

## 1. Ringkasan Produk

Aplikasi web berbasis browser untuk menganalisis data pengikut (*followers*) dan diikuti (*following*) Instagram dari file arsip resmi Meta (ZIP/JSON). Seluruh proses ekstraksi, validasi, komparasi, dan penyimpanan riwayat berjalan **100% di sisi klien (browser)** tanpa mengirim data ke server mana pun.

### Nilai Jual Utama (Value Proposition)

* **Privasi Absolut (Zero-Server):** File ZIP tidak pernah diunggah ke server. Aplikasi tetap berfungsi meski koneksi internet dimatikan (*airplane mode*) setelah halaman termuat.
* **Valid & Tahan Perubahan Format Meta:** Parser *schema-agnostic* yang menangani file terpecah (`followers_1.json`, `followers_2.json`, dst.) serta variasi struktur JSON Meta terbaru.
* **Pemantauan Berkelanjutan (Snapshot History):** Pengguna dapat menyimpan hasil analisis di browser (`IndexedDB`) dan membandingkan perubahan pengikut antar tanggal (*Recent Unfollowers* & *New Followers*).
* **Performa Skala Besar:** Mampu memproses 20.000+ akun tanpa *freeze* menggunakan Web Worker dan *virtualized list*.

---

## 2. Ruang Lingkup Fitur (Functional Requirements)

### 2.1 Upload, Ekstraksi & Validasi Arsip

* **Input:** Mendukung *drag-and-drop* atau pilih file `.zip` langsung dari unduhan Meta, serta upload manual beberapa file `.json` sekaligus.
* **Web Worker Processing:** Ekstraksi ZIP menggunakan `fflate` di *background thread* dengan indikator progres yang akurat.
* **Deteksi Error Cerdas:**
  * Jika pengguna salah ekspor format **HTML** (`followers_1.html`), tampilkan pesan error spesifik beserta panduan memilih format JSON.
  * Jika file wajib (`followers_*.json` / `following.json`) tidak ditemukan, jelaskan bagian yang perlu dicentang di Pusat Akun Meta.
  * Jika JSON korup, tangkap error secara aman tanpa merusak halaman.

### 2.2 Core Data Engine (Parser & Normalisasi)

* **Multi-part Support:** Membaca seluruh file yang cocok dengan pola `followers(_\d+)?\.json`, `following\.json`, dan `pending_follow_requests\.json`.
* **Fallback Ekstraksi Username:** Membaca username dengan urutan prioritas `string_list_data[0].value` -> `entry.title` -> parsing URL `href`.
* **Normalisasi & Deduplikasi:** Semua username dikonversi ke huruf kecil (*lowercase*), di-*trim*, dan dideduplikasi menggunakan `Map` sebelum dihitung.
* **Metadata:** Menyimpan `href` (tautan profil langsung) dan `timestamp` (tanggal mulai follow/diikuti).

### 2.3 Kategori Analisis & Statistik

Dashboard menampilkan ringkasan metrik utama dan tab daftar akun:

1. **Not Following Back:** Akun yang kamu ikuti, tetapi tidak mengikuti balik (mengecualikan akun di *Whitelist*).
2. **Mutuals:** Akun yang saling mengikuti.
3. **Fans:** Akun yang mengikuti kamu, tetapi tidak kamu ikuti balik.
4. **Pending Follow Requests:** Daftar permintaan follow yang belum diterima (jika file tersedia di arsip).
5. **Ringkasan Metrik:** Total Followers, Total Following, Mutuals, Not Following Back, Fans, dan *Follow-Back Ratio* (%).

### 2.4 Snapshot History & Diffing (IndexedDB)

* Setiap unggahan yang valid dapat disimpan sebagai **Snapshot** dengan label tanggal otomatis (bisa diubah namanya oleh pengguna).
* Pengguna dapat memilih dua snapshot (misalnya: *Minggu Lalu* vs *Hari Ini*) untuk melihat:
  * **Recent Unfollowers:** Akun yang ada di snapshot lama, tetapi hilang di snapshot baru.
  * **New Followers:** Akun baru yang muncul di snapshot terbaru.
  * **New Following & Unfollowed by Me:** Perubahan pada daftar akun yang diikuti pengguna.
* Tersedia tombol hapus per snapshot atau *Clear All Local Data*.

### 2.5 Whitelist / Ignore List

* Pengguna dapat menandai akun publik, artis, atau *brand* sebagai **"Abaikan" (Whitelist)**.
* Akun yang masuk *Whitelist* tersimpan di `IndexedDB` dan otomatis disembunyikan dari tab *Not Following Back* pada sesi saat ini maupun unggahan berikutnya.
* Tersedia tab/modal khusus untuk mengelola dan mengembalikan akun dari *Whitelist*.

### 2.6 Eksplorasi Data, Export & Mode Demo

* **Search & Sort:** Pencarian username *real-time* dan pengurutan berdasarkan alfabet (A–Z / Z–A) serta tanggal follow (Terbaru / Terlama).
* **Export CSV:** Unduh daftar akun pada tab aktif (misal: daftar *Not Following Back*) ke format `.csv`.
* **Mode Demo (Sample Data):** Tombol satu klik *"Coba dengan Data Contoh"* yang memuat data dummy realistis (termasuk 2 snapshot berbeda) agar pengunjung bisa mencoba seluruh fitur tanpa mengunggah ZIP pribadi.
* **Panduan Ekspor Interaktif:** Panduan ringkas *step-by-step* sesuai alur Pusat Akun Meta terbaru (Informasi dan izin Anda -> Ekspor informasi Anda -> Pengikut dan mengikuti -> Rentang: Sepanjang waktu -> Format: JSON).

---

## 3. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Aspek | Target / Standar |
| :--- | :--- |
| **Privasi** | 0 *network request* untuk data akun/ZIP. Verifikasi bisa dilakukan melalui tab Network DevTools. |
| **Performa Parsing** | Maksimal kurang dari 1,5 detik untuk arsip berisi 20.000 akun di perangkat kelas menengah. |
| **Performa Rendering** | 60 FPS saat *scrolling* daftar 10.000+ akun menggunakan virtualisasi (`@tanstack/react-virtual`). |
| **Validitas Data** | 100% lulus *unit test* untuk variasi struktur JSON Meta (array langsung, objek terbungkus, `title` fallback, multi-file, file HTML). |
| **Responsivitas** | Optimal di *desktop* dan *mobile browser* (karena banyak pengguna mengunduh arsip IG langsung dari HP). |

---

## 4. Arsitektur Teknis & Tech Stack

* **Framework:** Vite + React 19 + TypeScript
* **Styling:** Tailwind CSS
* **ZIP Processing:** `fflate` (dijalankan di dalam `zip.worker.ts`)
* **Local Persistence:** `idb` (wrapper untuk `IndexedDB`)
* **List Virtualization:** `@tanstack/react-virtual`
* **Testing:** `vitest` (fokus pada `parser.ts` dan `analyzer.ts`)
* **Deployment:** Vercel / Cloudflare Pages / GitHub Pages (100% Static Client-Side)

---

## 5. Matriks Penanganan Error (Edge Cases)

| Skenario | Kode Error | Tindakan Sistem |
| :--- | :--- | :--- |
| User upload ZIP format HTML | `HTML_EXPORT_DETECTED` | Tolak proses, tampilkan banner instruksi ekspor ulang dengan format JSON. |
| ZIP tidak berisi file followers/following | `MISSING_REQUIRED_FILES` | Tampilkan pesan file tidak lengkap + checklist data yang wajib dipilih di Meta. |
| File JSON rusak / gagal `JSON.parse` | `INVALID_JSON` | Tampilkan nama file yang bermasalah tanpa membuat aplikasi *crash*. |
| Akun hanya punya `following.json` (0 followers) | *(Valid)* | Tetap tampilkan dashboard dengan catatan jumlah followers 0. |
| Kuota `IndexedDB` penuh / mode Incognito terbatas | `STORAGE_UNAVAILABLE` | Tetap jalankan analisis di memori (RAM) dan tampilkan peringatan bahwa riwayat tidak disimpan. |

---

## 6. Roadmap Implementasi

* **Fase 1 — Core Engine & Testing:** Setup tipe data (`types/instagram.ts`), `parser.ts`, `analyzer.ts`, dan *unit test* Vitest untuk semua variasi format Meta.
* **Fase 2 — Worker & Persistence:** Implementasi `zip.worker.ts` dengan `fflate`, `storage.ts` (`IndexedDB` untuk snapshot & whitelist), serta generator `demo-data.ts`.
* **Fase 3 — UI & Virtualized Dashboard:** Bangun `UploadDropzone`, `DashboardStats`, `AccountTable` dengan `@tanstack/react-virtual`, `SnapshotSelector`, dan modal Whitelist.
* **Fase 4 — Polish & Verifikasi:** Tambah fitur Export CSV, panduan ekspor Meta, uji performa dengan 20.000+ dummy data, dan audit privasi (0 request keluar).