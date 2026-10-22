# Blueprint Project Bandingin

Dokumen acuan produk dan teknis untuk merawat serta mengembangkan aplikasi Bandingin yang sudah ada.

**Baseline:** implementasi yang ditinjau pada 22 Oktober 2026. Bagian 1–12 menjelaskan aplikasi saat ini dan aturan yang harus dipertahankan. Bagian 13 berisi usulan pengembangan, bukan fitur yang sudah tersedia.

## 1. Tujuan produk

Bandingin membantu pembeli menentukan kemasan produk yang paling hemat saat berbelanja kebutuhan sehari-hari di Indonesia.

Pertanyaan utama yang dijawab:

> “Untuk isi yang setara, produk mana yang lebih murah, dan berapa uang yang harus saya bayar sekarang?”

Pengguna seharusnya dapat membuka aplikasi, memasukkan dua harga beserta isinya, lalu memahami hasil dalam beberapa detik. Kalkulator menjadi layar utama; login dan onboarding tidak diperlukan.

| Aspek | Keputusan produk |
| --- | --- |
| Pengguna utama | Pembeli kebutuhan sehari-hari, terutama melalui ponsel |
| Bahasa | Bahasa Indonesia |
| Mata uang dan format | IDR, format angka `id-ID` |
| Perbandingan | Dua produk saat mulai, maksimal delapan produk |
| Koneksi | Dapat digunakan offline setelah aset aplikasi tersimpan |
| Data | Tersimpan di browser dan perangkat pengguna |
| Identitas visual | Logo Bandingin, aksen navy `#0a1d3d`, bentuk komponen yang ada |
| Prinsip UX | Input sedikit, hitungan langsung, hasil mudah dipahami |

Ukuran keberhasilan produk adalah kemudahan membandingkan saat berdiri di supermarket. Fitur baru harus membantu keputusan belanja tanpa menambah langkah yang tidak diperlukan.

## 2. Ruang lingkup

Fitur yang tersedia:

- Perbandingan berat, volume, jumlah barang, dan multipack.
- Normalisasi satuan yang kompatibel.
- Diskon persen, potongan rupiah, beli X gratis Y, dan cashback opsional.
- Mode Cepat dan Lanjutan dengan data perbandingan yang sama.
- Penanda termurah per satuan, penghematan, dan biaya terendah di kasir.
- Tambah, duplikat, tukar A/B, hapus produk, reset, dan undo untuk tindakan tertentu.
- Draft otomatis, riwayat tersimpan, dan preferensi perangkat.
- Tema Terang, Gelap, dan Sistem melalui satu tombol.
- Pemasangan PWA dan dukungan offline.

Di luar ruang lingkup aplikasi saat ini: akun, backend aplikasi, database server, sinkronisasi antarperangkat, katalog harga toko, pemindaian barcode/OCR, pembayaran, layanan AI, dan API berbayar.

Tidak tersedia konversi berat ke volume berdasarkan densitas. Produk dalam gram dan mililiter tidak boleh dibandingkan langsung.

## 3. Alur penggunaan dan struktur layar

### 3.1 Perbandingan cepat

1. Buka `/`; aplikasi menampilkan dua produk kosong dalam mode Cepat pada kunjungan pertama.
2. Masukkan harga kemasan, jumlah isi per item, dan satuannya.
3. Aplikasi menghitung ulang saat input berubah.
4. Isi produk kedua untuk mengaktifkan rekomendasi.
5. Lihat harga per satuan, produk paling hemat, selisih, dan biaya di kasir.
6. Simpan hasil bila ingin membukanya kembali dari Riwayat.

Contoh harga hanya dimuat melalui tombol **Coba contoh**. Draft lama dipulihkan ketika tersedia; contoh tidak menggantikan data pengguna secara otomatis.

### 3.2 Mode Cepat dan Lanjutan

| Perilaku | Cepat | Lanjutan |
| --- | --- | --- |
| Harga, jumlah, satuan | Input ditampilkan | Input ditampilkan |
| Nama produk | Ditampilkan sebagai teks jika sudah diisi | Dapat diedit |
| Isi dalam kemasan | Disembunyikan sebagai input | Dapat diedit |
| Promo dan cashback | Disembunyikan sebagai input | Dapat diedit |
| Penyesuaian lanjutan yang aktif | Ringkasan dan tombol untuk membukanya | Kontrol lengkap |
| Mesin hitung | Sama | Sama |
| Data saat berpindah mode | Dipertahankan | Dipertahankan |

Mode Cepat mengubah tampilan, bukan arti perhitungan. Contohnya, multipack tiga item dengan diskon 20% tetap dihitung setelah pengguna kembali ke mode Cepat. Jika pengaturan tersembunyi tidak valid, pengguna diarahkan untuk memeriksanya di mode Lanjutan.

### 3.3 Susunan antarmuka

| Area | Isi dan tanggung jawab |
| --- | --- |
| Header | Identitas Bandingin, Riwayat, tombol tema, dan akses pemasangan pada desktop |
| Pengantar | Judul singkat dan status privasi/offline |
| Toolbar kalkulator | Jumlah produk, tukar A/B, reset, dan pilihan mode |
| Navigasi produk ponsel | Tautan langsung ke setiap kartu produk |
| Kartu produk | Input, penyesuaian, total isi, harga per satuan, dan biaya di kasir |
| Hasil | Satuan pembanding, pemenang atau seri, penghematan, dan simpan |
| Ringkasan ponsel | Hasil singkat ketika hasil lengkap berada di luar tampilan |
| Footer | Informasi penyimpanan lokal dan akses pemasangan pada ponsel |

Riwayat, cara pakai, petunjuk pemasangan, konfirmasi reset, dan konfirmasi hapus semua tampil sebagai dialog pada halaman yang sama. Pergantian tema tidak menggunakan popup.

Ringkasan mengambang disembunyikan saat pengguna mengedit input pada ponsel, saat dialog terbuka, ketika ada notifikasi, atau ketika hasil lengkap sudah terlihat. Perilakunya diatur melalui `Calculator` dan `useMobileKeyboard`.

### 3.4 Umpan balik dan aksesibilitas

- Gunakan keyboard numerik/desimal untuk input angka.
- Pertahankan posisi kursor saat harga diformat ulang.
- Sediakan tombol kosongkan tanpa memindahkan fokus dari input.
- Tampilkan error di dekat field; jangan menggunakan alert browser untuk validasi.
- Gunakan label, penanda “Paling hemat”, dan teks hasil; warna tidak menjadi satu-satunya pembeda.
- Sediakan fokus keyboard, skip link, dialog dengan pengelolaan fokus, dan pengumuman hasil melalui `aria-live`.
- Kontrol utama memiliki target sentuh sekitar 44 × 44 px; input memiliki tinggi minimal 50 px.
- Hormati safe-area perangkat dan `prefers-reduced-motion`.
- Konfirmasi sebelum reset yang mengosongkan isian dan sebelum menghapus seluruh riwayat.
- Gunakan undo untuk tindakan yang sudah didukung, termasuk penghapusan produk atau satu riwayat. Notifikasi dengan undo tersedia selama delapan detik.

## 4. Arsitektur aplikasi

Bandingin menggunakan satu aplikasi frontend dengan ekspor statis. React mengelola interaksi; fungsi domain murni mengelola perhitungan. Penyimpanan browser dan service worker memiliki tanggung jawab terpisah.

```mermaid
flowchart TD
    Page["App Router: halaman /"] --> UI["Calculator: state dan tindakan pengguna"]
    UI --> Cards["ProductCard dan NumericField"]
    Cards --> Parse["input.ts: parsing dan posisi kursor"]
    Parse --> Products["Product[] dalam React"]
    Products --> Engine["calculator.ts: validasi dan perhitungan"]
    Engine --> Result["Harga per satuan dan ComparisonSummary"]
    Products --> Backup["localStorage: backup draft langsung"]
    Products --> Draft["IndexedDB: draft setelah debounce"]
    UI --> History["IndexedDB: riwayat yang disimpan pengguna"]
    Preferences["localStorage: tema, mode, satuan"] --> UI
    Preferences --> Theme["Bootstrap tema sebelum tampilan pertama"]
    Build["Build statis"] --> SW["Service worker: cache aset offline"]
    SW --> Page
```

### 4.1 Stack yang digunakan

Versi berikut merupakan snapshot dari [package.json](package.json), bukan instruksi untuk selalu memakai versi terbaru.

| Lapisan | Implementasi |
| --- | --- |
| Framework | Next.js 16.4.2, App Router, ekspor statis |
| UI dan state | React 19.3.1, hook React, tanpa pustaka state tambahan |
| Bahasa | TypeScript 7.0.2 dengan `strict: true` |
| Styling | Tailwind CSS 4.3.3 dan CSS custom properties |
| Komponen | Komponen UI milik proyek dengan pola shadcn/ui dan primitive Radix |
| Ikon dan font | Lucide dan Plus Jakarta Sans yang dibundel lokal |
| Penyimpanan | IndexedDB native dan localStorage |
| PWA | Manifest dan service worker yang dibuat saat build |
| Unit test | Vitest 5.0.5 dan fake-indexeddb |
| Pengujian browser | Playwright 1.64.1 |
| Lint | Biome 2.5.15 |
| Lingkungan pengembangan | Node.js minimal 22.12 dan npm |

Versi dependensi dikunci di `package.json` dan `package-lock.json`. Penambahan dependensi harus memiliki kebutuhan yang jelas.

### 4.2 Peta modul

| File atau direktori | Tanggung jawab |
| --- | --- |
| [src/app/page.tsx](src/app/page.tsx) | Entry halaman kalkulator |
| [src/app/layout.tsx](src/app/layout.tsx) | Bahasa halaman, metadata, favicon, manifest, viewport, bootstrap tema |
| [src/app/globals.css](src/app/globals.css) | Token warna, komponen dasar, transisi, safe-area, reduced motion |
| [src/components/calculator.tsx](src/components/calculator.tsx) | Orkestrasi produk, preferensi, draft, riwayat, dialog, dan undo |
| [src/components/product-card.tsx](src/components/product-card.tsx) | Form produk, mode tampilan, multipack, promo, cashback, total isi |
| [src/components/numeric-field.tsx](src/components/numeric-field.tsx) | Input angka, paste, clear, error, dan pemulihan kursor |
| [src/components/comparison-summary.tsx](src/components/comparison-summary.tsx) | Presentasi rekomendasi, seri, penghematan, dan biaya kasir |
| [src/components/theme-switcher.tsx](src/components/theme-switcher.tsx) | Tombol siklus tema satu langkah |
| [src/components/ui](src/components/ui) | Primitive tombol dan dialog yang digunakan bersama |
| [src/lib/calculator.ts](src/lib/calculator.ts) | Model produk, satuan, validasi, promo, ranking, formatter hasil |
| [src/lib/input.ts](src/lib/input.ts) | Parsing input lokal dan pemetaan posisi kursor |
| [src/lib/product-display.ts](src/lib/product-display.ts) | Ringkasan penyesuaian dan label total isi |
| [src/lib/storage.ts](src/lib/storage.ts) | Akses IndexedDB dan backup draft |
| [src/lib/preferences.ts](src/lib/preferences.ts) | Kontrak preferensi, pembacaan aman, subscription, script tema awal |
| [src/hooks](src/hooks) | Integrasi preferensi, PWA, dan deteksi pengeditan pada ponsel |
| [scripts/build-sw.mjs](scripts/build-sw.mjs) | Membuat daftar precache dan versi service worker |
| [scripts/serve.mjs](scripts/serve.mjs) | Server pratinjau statis untuk hasil build |
| [public](public) | Manifest, favicon, dan ikon pemasangan |

Fungsi perhitungan tidak bergantung pada React, DOM, IndexedDB, atau koneksi internet. Perubahan presentasi tidak boleh membuat mesin hitung alternatif di dalam komponen.

## 5. Model data dan state

### 5.1 Produk

Kontrak utama berada di `src/lib/calculator.ts`.

```ts
interface Product {
  id: string;
  name: string;
  price: string;
  quantity: string;
  unit: "mg" | "g" | "kg" | "ml" | "L" | "pcs";
  packs: string;
  promotion: "none" | "percentage" | "fixed" | "buy-get";
  discount: string;
  buy: string;
  free: string;
  cashback: string;
  cashbackCap: string;
  includeCashback: boolean;
}
```

Angka form disimpan sebagai string agar nilai kosong dan input yang belum selesai, seperti `1,`, tidak hilang saat pengguna mengetik atau melakukan refresh. Pemformatan tampilan dipisahkan dari nilai yang masuk ke perhitungan.

Default satu produk: nama, harga, dan jumlah kosong; satu item per kemasan; tanpa promo; cashback tidak dihitung. Nilai awal `buy = "2"` dan `free = "1"` hanya digunakan ketika jenis promo `buy-get` dipilih. Satuan terakhir pengguna digunakan untuk produk baru; default awalnya `g`.

### 5.2 Hasil dan riwayat

```ts
interface ProductResult {
  product: Product;
  dimension: "weight" | "volume" | "count";
  totalQuantity: number;
  originalCost: number;
  checkoutCost: number;
  cashbackAmount: number;
  effectiveCost: number;
  baseUnitPrice: number;
}

interface HistoryEntry {
  id: string;
  savedAt: number; // timestamp milidetik
  products: Product[];
}
```

Riwayat menyimpan snapshot produk. Hasil perbandingan dihitung kembali dari snapshot saat dibuka; objek hasil perhitungan tidak menjadi sumber data yang disimpan.

### 5.3 Pemilik state

| State | Pemilik dan masa simpan |
| --- | --- |
| Produk yang sedang dibandingkan | `Calculator`; dipulihkan dari draft |
| Pilihan basis hasil, misalnya 100 g atau kg | State `Calculator`; belum dipersist sebagai preferensi |
| Mode, tema, dan satuan terakhir | Preferensi lokal dan `usePreferences` |
| Dialog, notifikasi, status simpan | State antarmuka pada `Calculator` |
| Field yang sudah diedit, accordion promo/cashback | State lokal `ProductCard` |
| Posisi kursor input | Ref pada `NumericField` |
| Hasil perhitungan | Diturunkan dari produk, tidak perlu state tersendiri |

## 6. Mesin perhitungan

### 6.1 Normalisasi dimensi

| Dimensi | Satuan input | Faktor terhadap satuan dasar | Basis hasil |
| --- | --- | --- | --- |
| Berat | mg | 0,001 g | 100 g atau kg |
| Berat | g | 1 g | 100 g atau kg |
| Berat | kg | 1.000 g | 100 g atau kg |
| Volume | ml | 1 ml | 100 ml atau liter |
| Volume | L | 1.000 ml | 100 ml atau liter |
| Jumlah | pcs | 1 pcs | pcs |

Perbandingan hanya lengkap jika sedikitnya dua produk valid dan semuanya berada pada dimensi yang sama. Penambahan satu kartu kosong membuat rekomendasi menunggu sampai kartu itu diisi atau dihapus.

### 6.2 Harga dan jumlah

Definisi:

- `P`: harga satu kemasan sebelum promo.
- `Q`: isi per item.
- `N`: jumlah item dalam satu kemasan.
- `F`: faktor konversi satuan input ke satuan dasar.
- `B`: basis hasil; 100 untuk per 100 g/ml, 1.000 untuk per kg/liter, atau 1 untuk pcs.

Tanpa promo beli-gratis:

```text
totalQuantity = Q × N × F
checkoutCost  = P, atau harga setelah diskon langsung
```

Untuk beli X gratis Y, dihitung satu set promo lengkap:

```text
checkoutCost  = P × X
totalQuantity = Q × N × (X + Y) × F
```

Harga Rp12.000 untuk tiga sachet masing-masing 80 g berarti `P = 12000`, `Q = 80`, dan `N = 3`. Total isinya 240 g, bukan harga tiga kali Rp12.000.

### 6.3 Diskon dan cashback

Jenis promo langsung bersifat saling eksklusif: tanpa promo, diskon persen, potongan rupiah, atau beli-gratis. Multipack dan cashback dapat digunakan bersama jenis promo tersebut.

```text
Diskon persen: checkoutCost = max(0, P × (1 − diskon / 100))
Potongan Rp:   checkoutCost = max(0, P − potongan)

cashbackAmount = min(checkoutCost × cashback / 100, batas, checkoutCost)

Jika includeCashback = false:
  effectiveCost = checkoutCost

Jika includeCashback = true:
  effectiveCost = max(0, checkoutCost − cashbackAmount)

baseUnitPrice = effectiveCost / totalQuantity
harga pada basis hasil = baseUnitPrice × B
```

Batas cashback kosong berarti tanpa batas nominal; batas `0` berarti cashback nol. Cashback dihitung dari harga setelah diskon langsung, dan tidak mengubah uang yang dibayar di kasir.

### 6.4 Penentuan hasil

Produk diurutkan berdasarkan `baseUnitPrice`, bukan harga kemasan.

```text
selisih per basis = (harga dasar runner-up − harga dasar pemenang) × B
hemat persen = selisih harga dasar / harga dasar runner-up × 100%
```

Untuk lebih dari dua produk, runner-up adalah pilihan termurah berikutnya. Penghematan tidak dihitung terhadap produk termahal secara otomatis; pembanding disebutkan di hasil.

Biaya kasir terendah ditentukan secara terpisah dari `checkoutCost`. Seri harga satuan ditangani menggunakan toleransi numerik yang ditetapkan mesin hitung. Jika semua harga satuan sama, tidak ada pemenang tunggal. Jika beberapa produk termurah seri sementara produk lain lebih mahal, semua produk termurah ditandai.

Perhitungan menggunakan presisi penuh `number` JavaScript, tanpa pembulatan untuk menentukan pemenang. Tampilan Rupiah menggunakan paling banyak dua angka desimal. Jika harga runner-up nol, persentase tidak dihitung dengan pembagian nol.

### 6.5 Contoh acuan

| Produk | Harga | Isi | Harga per 100 g | Bayar di kasir |
| --- | --- | --- | --- | --- |
| A | Rp18.000 | 400 g | Rp4.500 | Rp18.000 |
| B | Rp34.000 | 850 g | Rp4.000 | Rp34.000 |

Produk B hemat Rp500 per 100 g, atau sekitar 11,1% dibanding A. Produk A tetap memiliki biaya pembelian awal yang lebih rendah.

### 6.6 Validasi

| Nilai | Batas saat ini |
| --- | --- |
| Harga kemasan | Angka finite, 0–1 triliun rupiah |
| Isi per item | Lebih dari nol, maksimal 1 miliar |
| Item per kemasan | Bilangan bulat 1–10.000 |
| Diskon persen dan cashback | 0–100% |
| Potongan rupiah dan batas cashback | 0–1 triliun rupiah; batas cashback boleh kosong |
| Kemasan dibeli dan gratis | Masing-masing bilangan bulat 1–1.000 |
| Satuan dan jenis promo | Harus termasuk pilihan yang dikenali |

Input kosong, negatif, tidak valid, serta satuan berbeda dimensi harus menghasilkan state yang jelas tanpa `NaN`, `Infinity`, harga efektif negatif, atau rekomendasi palsu.

## 7. Input lokal dan pemformatan

Nilai kanonis dan tampilan harga memiliki tugas berbeda. Contohnya, nilai `18000.50` dapat ditampilkan sebagai `18.000,50`, dengan awalan Rp terpisah di komponen.

| Contoh input | Penanganan |
| --- | --- |
| Harga `18000` | Ditampilkan sebagai `18.000` |
| Paste harga `Rp18.000,50` | Menjadi nilai `18000.50` |
| Paste harga `18,000.50` | Menjadi nilai `18000.50` |
| Paste jumlah `1.500` | Menjadi `1500` sesuai pengelompokan ribuan Indonesia |
| Paste jumlah `1,5` | Menjadi `1.5` |
| Jumlah yang diketik `1.5` atau `1,5` | Diterima sebagai nilai desimal |
| Input jumlah belum selesai `1,` | Dipertahankan dalam draft |
| Nilai negatif atau teks tidak valid | Tidak diam-diam diubah menjadi angka positif yang sah |

Perbedaan penanganan jumlah saat paste dan saat mengetik adalah perilaku yang ada sekarang. Angka bertitik dapat ambigu; perubahan aturan ini harus disertai pengujian kompatibilitas draft dan panduan pengguna.

Posisi kursor dipetakan berdasarkan digit dan tanda desimal, bukan panjang string tampilan. Backspace/Delete di sekitar titik pengelompokan juga ditangani agar pengeditan di tengah angka tetap nyaman.

## 8. Penyimpanan lokal dan kompatibilitas data

| Lokasi | Nama/key | Isi |
| --- | --- | --- |
| IndexedDB | Database `bandingin-local`, versi 1 | Database perangkat saat ini |
| Object store | `settings`, key `draft` | Array produk yang sedang dikerjakan |
| Object store | `history`, keyPath `id` | Snapshot perbandingan yang disimpan pengguna |
| localStorage | `bandingin-draft-backup` | Backup sinkron draft terbaru |
| localStorage | `bandingin-preferences` | `{ theme, mode, unit }` |

### 8.1 Menyimpan dan memulihkan draft

1. Setiap perubahan produk memperbarui state dan backup localStorage langsung.
2. Setelah penyimpanan awal selesai dimuat, perubahan ditulis ke IndexedDB dengan debounce 250 ms.
3. Backup dihapus setelah transaksi IndexedDB berhasil, hanya jika isinya masih sama dengan snapshot yang baru ditulis.
4. Saat dibuka kembali, backup yang valid diprioritaskan; jika tidak ada, aplikasi membaca draft IndexedDB.
5. Draft hasil pemulihan tidak menimpa input baru yang sudah diketik pengguna selama proses pemuatan.

Data yang dibaca divalidasi: 2–8 produk, ID unik, bentuk field yang dikenali, serta unit dan jenis promo yang didukung. Validasi bentuk penyimpanan tetap mengizinkan angka form yang belum selesai; validasi untuk menghitung dilakukan oleh mesin hitung.

### 8.2 Riwayat dan preferensi

Riwayat disimpan secara eksplisit melalui tombol simpan, diurutkan berdasarkan waktu terbaru, dan dibatasi 50 perbandingan. Menghapus riwayat tidak mengosongkan draft. Membuka satu riwayat memuat kembali produk ke kalkulator.

Default preferensi adalah `theme: "system"`, `mode: "quick"`, dan `unit: "g"`. Preferensi yang rusak atau tidak didukung dipulihkan ke nilai yang aman. Perubahan preferensi antartab diikuti melalui event penyimpanan.

Jika penyimpanan tidak tersedia, kalkulator tetap dapat menghitung dan menampilkan penjelasan status penyimpanan. Riwayat tidak disinkronkan ke server; menghapus data situs pada browser juga menghapus data lokal.

Pertahankan nama database, store, dan key selama tidak ada migrasi yang dirancang serta diuji. Pembaruan tema atau tampilan tidak boleh mereset data lama.

## 9. Tema dan identitas visual

| Token | Terang | Gelap |
| --- | --- | --- |
| Latar utama | `#faf9f6` | `#151a23` |
| Permukaan kartu | `#ffffff` | `#1e2530` |
| Warna brand solid | `#0a1d3d` | `#0a1d3d` |
| Aksen teks utama | `#0a1d3d` | `#abc5e9` untuk kontras pada permukaan gelap |

Navy menggantikan aksen ungu; latar terang tidak diganti menjadi navy. Gunakan token semantik untuk permukaan, border, teks, sukses, peringatan, dan error.

Tombol tema berputar **Terang → Gelap → Sistem → Terang**. Sistem adalah default dan mengikuti perubahan tema perangkat. Nama aksesibel tombol menyebut tema saat ini dan pilihan berikutnya.

Script sinkron `THEME_BOOTSTRAP` di `<head>` membaca preferensi dan menerapkan `data-theme` sebelum tampilan pertama. Hook mengikuti perubahan selanjutnya. Jangan mengganti mekanisme ini dengan pembacaan tema yang baru berjalan setelah komponen tampil.

Metadata menunjuk favicon, ikon layar utama, dan manifest navy melalui alamat aset baru, termasuk `/favicon-navy.ico` dan `/manifest-navy.webmanifest`. Nama aset baru membantu menghindari favicon lama dari cache. Bentuk logo tetap dipertahankan.

## 10. PWA dan perilaku offline

Manifest menetapkan bahasa `id-ID`, mode `standalone`, `start_url: "/"`, dan scope `/`. Aplikasi menyediakan ikon 192 px, 512 px, maskable, Apple touch icon, serta favicon ICO/SVG.

Proses build:

```mermaid
flowchart LR
    Source["Source aplikasi"] --> Next["next build --webpack"]
    Next --> Export["Ekspor statis: out/"]
    Export --> Generator["build-sw.mjs: daftar aset dan hash"]
    Generator --> Worker["out/sw.js"]
    Worker --> Hosting["Static hosting HTTPS"]
```

Aturan cache saat ini:

- Service worker didaftarkan pada build produksi; development tidak mendaftarkannya.
- Aset ekspor, selain source map dan service worker itu sendiri, dimasukkan ke precache.
- Navigasi mencoba jaringan terlebih dahulu dengan batas tunggu tiga detik; jika gagal, gunakan cache halaman atau shell `/`.
- Permintaan aset GET dari origin yang sama memakai cache terlebih dahulu.
- Worker baru menunggu siklus aktivasi normal; tidak memaksa `skipWaiting` pada sesi yang sedang digunakan.
- Saat aktivasi, cache lama dengan awalan `bandingin-` dibersihkan. IndexedDB dan localStorage tidak dihapus.

Pengguna perlu membuka aplikasi dengan internet sampai status siap offline sebelum menggunakannya tanpa koneksi. Dukungan pemasangan mengikuti kemampuan browser; ketika prompt pemasangan tidak tersedia, aplikasi menampilkan petunjuk Android/Chrome atau iPhone/Safari.

## 11. Pengujian dan kriteria penerimaan

| Area | Cakupan yang harus dipertahankan | Sumber pengujian |
| --- | --- | --- |
| Perhitungan | Konversi satuan, promo, cashback, presisi, seri, beberapa produk | `tests/unit/calculator.test.ts` |
| Input dan presentasi | Rupiah, paste, kursor, preferensi, total isi, penyesuaian | `tests/unit/input.test.ts` |
| Penyimpanan | Draft, backup, riwayat, urutan, batas 50, pemulihan data | `tests/unit/storage.test.ts` |
| Alur belanja | Perhitungan langsung, kontrol produk, promo, validasi, riwayat, offline reload | `tests/e2e/calculator.spec.ts` |
| Kenyamanan penggunaan | Mode, tema, tema sebelum hydration, kursor, draft, ukuran layar, ikon, reduced motion | `tests/e2e/usability.spec.ts` |

Playwright menjalankan proyek desktop Chrome dan emulasi Pixel 7 terhadap ekspor produksi. Matriks lebar mencakup 320, 375, 390, 430, 768, 1280, dan 1440 px, pada kedua mode dan tema. Pengujian khusus keyboard ponsel dilewati pada proyek desktop.

Kriteria penerimaan perubahan:

1. Contoh 400 g/Rp18.000 dan 850 g/Rp34.000 tetap menghasilkan Rp4.500 dan Rp4.000 per 100 g.
2. Rekomendasi hanya muncul ketika seluruh produk valid dan kompatibel.
3. Cashback tidak mengurangi harga efektif tanpa pilihan eksplisit pengguna.
4. Perpindahan mode dan tema tidak mengubah isi produk atau hasil hitung.
5. Refresh segera setelah mengetik dapat memulihkan draft yang belum selesai.
6. Tema yang tersimpan berlaku sebelum hydration, termasuk saat mengikuti tema perangkat.
7. Tidak ada overflow horizontal pada matriks lebar; input promo tetap memiliki ruang untuk angka.
8. Ringkasan mengambang tidak menutupi input ketika pengguna mengetik pada ponsel.
9. Setelah precache siap, reload dan perhitungan dapat berjalan tanpa internet.
10. Lint, type checking, unit test, build, serta E2E yang relevan lulus.

Pengujian browser yang tersedia menggunakan Chromium. Pemeriksaan perangkat nyata, Safari/iOS, screen reader, pembesaran teks, dan kontras tetap menjadi bagian QA manual untuk rilis; hasil emulasi tidak menggantikan pemeriksaan tersebut.

## 12. Pengembangan dan deployment

### Pengembangan lokal

```sh
npm ci
npm run dev
```

Alamat default: `http://127.0.0.1:3000`.

### Pemeriksaan dan pratinjau produksi

```sh
npm run check
npm run test:e2e
npm run preview
```

`npm run check` menjalankan TypeScript, lint, unit test, lalu build. E2E dijalankan setelah build agar menguji aplikasi yang sama dengan artefak deployment. Playwright dapat menyalakan server pratinjau sendiri.

Alamat pratinjau default: `http://127.0.0.1:4173`. `npm start` juga melayani ekspor statis. Server pratinjau adalah alat lokal, bukan backend aplikasi.

### Deployment statis

| Pengaturan | Nilai |
| --- | --- |
| Build command | `npm run build` |
| Output | `out/` |
| Konfigurasi Vercel | `vercel.json` |
| Lokasi aplikasi | Root domain karena URL aset dan scope menggunakan `/` |
| Produksi | HTTPS untuk service worker |
| Konfigurasi rahasia | Tidak diperlukan untuk fitur aplikasi saat ini |

Host harus melayani `sw.js` sebagai JavaScript dengan cache yang direvalidasi, scope `/`, dan mendukung file manifest. Konfigurasi Vercel menetapkan header service worker, `nosniff`, referrer policy, serta pembatasan kamera, mikrofon, dan geolokasi.

Untuk rilis, buat ulang seluruh `out/` melalui script build. Jangan mengedit `out/sw.js` atau aset hash secara manual. Periksa satu perbandingan, tema, riwayat, ikon, dan reload offline setelah deployment.

## 13. Arah pengembangan berikutnya

Usulan berikut belum merupakan fitur yang diimplementasikan atau pekerjaan yang otomatis diotorisasi oleh dokumen ini.

| Prioritas | Usulan | Hasil yang diharapkan |
| --- | --- | --- |
| 1 | Pengujian rutin pada perangkat Android dan iPhone nyata | Mengonfirmasi perilaku keyboard, safe-area, pemasangan, dan aksesibilitas |
| 2 | CI untuk menjalankan pemeriksaan dan E2E pada perubahan kode | Regresi terdeteksi sebelum rilis; sesuaikan browser yang tersedia pada runner |
| 3 | Ekspor/impor riwayat lokal bila pengguna membutuhkannya | Pengguna dapat memindahkan data tanpa akun atau backend; perlu validasi skema dan konfirmasi penggantian data |

Setiap pengembangan harus mempertahankan mesin hitung tunggal, kompatibilitas data, akses offline, dan identitas visual yang telah disepakati. Perubahan rumus memerlukan contoh perhitungan dan unit test; perubahan UX memerlukan pengujian mode, tema, serta ukuran layar yang terdampak.
