# Panduan Portofolio 3D

Panduan ini untuk pemilik situs dan dibagi dua bagian:

- **Bagian A**: pemasangan, dikerjakan sekali saja.
- **Bagian B**: dipakai sehari-hari untuk menambah atau mengubah proyek, sertifikat, keahlian dan profil tanpa coding.

Semua contoh memakai domain `https://www.achmadikwanul.my.id`. Ganti dengan domain Anda jika berbeda.

## Isi ruangan

| Benda di kamar | Isinya | Diatur di admin |
| --- | --- | --- |
| Monitor di meja | "AchmadOS": tentang saya, keahlian, kontak, unduh CV | Profil |
| Bingkai di dinding | Sertifikat. Bisa dibuka seperti album, dan gambarnya bisa diperbesar | Sertifikat |
| Lemari | Proyek di dalam kotak. Klik kotak untuk melihat detailnya | Proyek |
| Bingkai emas di meja samping kasur | Album foto pribadi, tampil layar penuh dan bisa digeser kiri/kanan | Album |
| Rak buku dengan lampu neon | Keahlian, satu buku untuk satu keahlian | Keahlian |
| Saklar di dinding | Menyalakan atau mematikan lampu kamar (tombol `L`) | – |
| Lampu kelap-kelip | Mengganti pola lampu hias (tombol `F`) | – |

Tombol **Versi teks** di kanan atas membuka versi halaman biasa tanpa 3D. Versi inilah yang dibaca Google.

---

## A. Pemasangan pertama (sekali saja)

### 1. Buat database gratis di Supabase

1. Masuk ke <https://supabase.com>, lalu klik **New project**.
   - Isi nama, misalnya `portofolio`.
   - Buat password database dan simpan baik-baik.
   - Pilih region **Singapore**, lalu klik **Create**.
2. Setelah project siap, buka **SQL Editor → New query**.
3. Buka file `supabase/schema.sql` dari project ini, salin **seluruh** isinya, tempel, lalu klik **Run**.

Langkah 3 membuat tabel, aturan keamanan dan tempat penyimpanan gambar, sekaligus mengisi data portofolio Anda yang sekarang. File ini aman dijalankan ulang karena tidak menimpa data yang sudah Anda ubah.

### 2. Buat akun admin

1. Buka **Authentication → Users → Add user → Create new user**.
2. Isi email `achmadihwan0404@gmail.com` dan password yang kuat, centang **Auto Confirm User**, lalu simpan. Email ini sudah didaftarkan sebagai admin oleh `schema.sql`.
   - Ingin memakai email lain? Buka **Table Editor → admins → Insert row**, isi kolom `email`, lalu buat user dengan email tersebut.
3. Buka **Authentication → URL Configuration** dan isi:
   - **Site URL**: `https://www.achmadikwanul.my.id`
   - **Redirect URLs**: tambahkan `https://www.achmadikwanul.my.id/admin/`

   Langkah 3 diperlukan agar tautan "Lupa password" di email membuka halaman admin.

### 3. Salin dua kunci Supabase

Klik tombol **Connect** di bagian atas dashboard, atau buka **Settings → API Keys**. Salin dua nilai ini:

- **Project URL**, contohnya `https://abcd1234.supabase.co`
- **Publishable key**, yang diawali `sb_publishable_…`. Jika belum ada, pakai **anon** key.

> Jangan pernah memakai **secret key** atau **service_role** di situs ini. Kunci itu bisa mengubah seluruh database.

### 4. Isi pengaturan di Vercel, lalu deploy

1. Buka project di <https://vercel.com>. Jika belum ada, klik **Add New → Project**, pilih repository GitHub `myportofolio`, lalu **Import**.
2. Buka **Settings → Environment Variables** dan tambahkan tiga variabel ini:

   | Name | Value |
   | --- | --- |
   | `VITE_SITE_URL` | `https://www.achmadikwanul.my.id` |
   | `VITE_SUPABASE_URL` | Project URL dari langkah 3 |
   | `VITE_SUPABASE_ANON_KEY` | Publishable key dari langkah 3 |

3. Buka tab **Deployments**, klik **⋯** pada deployment teratas, lalu pilih **Redeploy**. Setiap kali Environment Variables diubah, lakukan Redeploy agar perubahannya terpakai.
4. Pastikan domain sudah terpasang di **Settings → Domains**.

### 5. Siapkan tombol "Perbarui SEO"

1. Di Vercel, buka **Settings → Git → Deploy Hooks**.
2. Isi nama `admin` dan branch `main`, klik **Create Hook**, lalu salin URL-nya (diawali `https://api.vercel.com/`).
3. Buka `https://www.achmadikwanul.my.id/admin/` dan masuk.
4. Buka tab **Pengaturan**, tempel URL tadi, lalu klik **Simpan URL**.

### 6. Jaga database tetap aktif

Supabase versi gratis akan berhenti sementara (*pause*) jika seminggu tidak ada aktivitas. Project ini sudah punya jadwal otomatis di GitHub yang mengaksesnya setiap 3 hari. Anda tinggal mengisi kuncinya:

1. Di GitHub, buka repository, lalu **Settings → Secrets and variables → Actions → New repository secret**.
2. Buat dua secret:
   - `SUPABASE_URL`, berisi Project URL
   - `SUPABASE_ANON_KEY`, berisi publishable key
3. Uji di tab **Actions → Keep Supabase awake → Run workflow**. Centang hijau berarti berhasil.

Jika repository tidak mendapat commit selama 60 hari, GitHub mematikan jadwal ini dan mengirim email. Aktifkan lagi dari tab **Actions**.

Jika database sempat pause, buka dashboard Supabase dan klik **Restore project**. Selama pause, situs tetap terbuka dengan isi dari build terakhir, tetapi gambar yang diunggah lewat admin tidak tampil.

### 7. Daftarkan ke Google agar mudah dicari dengan nama Anda

1. Buka <https://search.google.com/search-console> dan klik **Add property**. Pilih **URL prefix**, lalu isi `https://www.achmadikwanul.my.id/`.
2. Pilih metode **HTML tag** dan salin nilai di dalam `content="…"` saja.
3. Di Vercel, tambahkan Environment Variable `VITE_GOOGLE_SITE_VERIFICATION` berisi nilai tadi, lalu **Redeploy**.
4. Kembali ke Search Console dan klik **Verify**.
5. Buka menu **Sitemaps**, ketik `sitemap.xml`, lalu klik **Submit**.
6. Buka menu **URL Inspection**, tempel `https://www.achmadikwanul.my.id/`, lalu klik **Request indexing**. Ulangi untuk `https://www.achmadikwanul.my.id/id/`.
7. Opsional: buka <https://www.bing.com/webmasters> dan pilih **Import from Google Search Console**.

Google biasanya butuh beberapa hari sampai beberapa minggu untuk mulai menampilkan situs baru.

---

## B. Mengelola isi tanpa coding

### Masuk ke admin

Buka `https://www.achmadikwanul.my.id/admin/`, lalu masukkan email dan password admin.

Jika lupa password, klik **Lupa password?**, buka email dari Supabase, klik tautannya, lalu buat password baru.

### Menambah proyek

1. Buka tab **Proyek** dan klik **Tambah proyek**.
2. Isi **Judul** dan **Deskripsi** dalam bahasa Inggris (wajib). Kolom bahasa Indonesia boleh kosong; jika kosong, teks bahasa Inggris yang ditampilkan.
3. Pada **Screenshot**, klik **Unggah file** atau tempel URL gambar. Gambar otomatis dikecilkan dan diubah ke WebP. Rasio 16:10 terlihat paling bagus.
4. Isi **Teknologi**, dipisahkan koma, misalnya `React, Node.js, PostgreSQL`.
5. Opsional: isi **Link demo**, **Link source code** dan **Tahun**.
6. Nyalakan **Proyek unggulan** untuk memberi label ★ Unggulan.
7. Biarkan **Tayang di situs** menyala. Jika dimatikan, proyek disimpan sebagai draf dan tidak tampil.
8. Klik **Simpan**.

Proyek muncul sebagai kotak di lemari. Proyek teratas di daftar diletakkan di rak setinggi mata. Lemari memuat 9 kotak; proyek ke-10 dan seterusnya tetap muncul di daftar proyek dan di versi teks.

### Menambah sertifikat

1. Buka tab **Sertifikat** dan klik **Tambah sertifikat**.
2. Isi **Nama sertifikat**, **Penerbit** dan **Tahun**.
3. Unggah **Gambar sertifikat** berupa foto atau hasil scan.
4. Opsional: isi **Link verifikasi** dan **ID kredensial**. Keduanya muncul di album sebagai tombol verifikasi.
5. Klik **Simpan**.

Dinding memuat 9 bingkai. Jika sertifikat lebih dari 9, bingkai terakhir berubah menjadi "+N", dan semua sertifikat tetap bisa dilihat di album.

### Menambah keahlian

1. Buka tab **Keahlian** dan klik **Tambah keahlian**.
2. Isi **Nama**, lalu pilih **Ikon** dan **Kategori** (frontend, backend, database, mobile atau tools).
3. Klik **Simpan**.

Rak buku menampilkan 14 keahlian pertama. Semua keahlian tetap tampil di panel keahlian dan di versi teks.

### Mengisi album foto

Album terbuka saat pengunjung mengklik bingkai emas di meja samping kasur. Album juga tampil sebagai bagian "Album foto" di versi teks.

1. Buka tab **Album** dan klik **Tambah foto**.
2. Klik **Unggah file** dan pilih foto. Foto otomatis dikecilkan ke format WebP.
3. Isi **Keterangan** jika ingin (boleh dikosongkan), lalu klik **Simpan**.

Foto paling atas menjadi sampul bingkai. Atur urutannya dengan tombol panah. Jika album kosong, bingkai memakai foto alternatif dari tab Profil.

> Jika tab Album menampilkan pesan gagal memuat, tabel album belum dibuat. Buka Supabase → **SQL Editor** → **New query**, tempel seluruh isi file `supabase/album.sql`, lalu klik **Run**. Cukup sekali.

### Mengubah profil

Tab **Profil** terdiri dari tiga kartu:

- **Identitas**: nama lengkap, variasi ejaan nama, jabatan, headline, ringkasan, tentang saya, pendidikan, lokasi, poin keahlian, dan status terbuka untuk peluang kerja.
- **Kontak**: email, WhatsApp, GitHub, LinkedIn dan Instagram.
- **Foto & CV**: foto profil, foto alternatif dan CV (PDF).

Klik **Simpan profil** setelah selesai.

Di mana foto tampil:

- **Foto profil**: bingkai foto di meja kerja, aplikasi "Tentang saya" di monitor, dan bagian atas versi teks.
- **Foto alternatif**: bagian "Tentang saya" di versi teks. Foto ini juga menjadi sampul bingkai emas di meja samping kasur selama album masih kosong.
- **Foto album**: diatur di tab **Album** (lihat "Mengisi album foto").

Dua kolom berikut paling penting untuk Google:

- **Variasi ejaan nama (SEO)**: tulis ejaan lain yang mungkin diketik orang, misalnya `Achmad Ikhwanul Musthofa, Ahmad Ikwanul Mustofa`. Dengan begitu nama Anda tetap dikenali walau ejaannya berbeda.
- **Ringkasan (deskripsi Google)**: kalimat pendek, sekitar 150 karakter, yang muncul di bawah judul pada hasil pencarian.

### Mengatur urutan, menyembunyikan dan menghapus

Setiap baris di daftar punya tombol berikut:

| Tombol | Fungsi |
| --- | --- |
| Panah atas / bawah | Memindahkan urutan |
| Mata | Menampilkan atau menyembunyikan (draf) |
| Pensil | Mengubah isi |
| Tempat sampah | Menghapus, dengan konfirmasi terlebih dulu |

### Setelah mengubah isi

- **Di situs**: perubahan langsung terlihat setelah halaman di-refresh.
- **Untuk Google dan pratinjau tautan**: setelah selesai mengedit, klik **Pengaturan → Perbarui SEO sekarang**. Versi yang dibaca Google serta pratinjau tautan di WhatsApp dan LinkedIn akan ikut diperbarui. Prosesnya sekitar 1–2 menit.

---

## C. Tips agar nama Anda mudah ditemukan

- Pasang tautan situs di bio GitHub, LinkedIn dan Instagram, serta di CV.
- Isi GitHub, LinkedIn dan Instagram di tab **Profil**. Google memakainya untuk menghubungkan profil-profil itu dengan nama Anda.
- Isi **Variasi ejaan nama** dan **Ringkasan**.
- Tambahkan proyek dan sertifikat secara berkala, lalu klik **Perbarui SEO sekarang**.

## D. Jika ada masalah

| Masalah | Solusi |
| --- | --- |
| Muncul **Akses ditolak** setelah masuk | Email belum ada di tabel `admins`. Buka Supabase → **Table Editor → admins → Insert row**. |
| Admin menampilkan **Supabase belum terhubung** | `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` belum diisi di Vercel, atau Vercel belum di-Redeploy. |
| Email lupa password tidak datang | Cek folder spam. Layanan email bawaan Supabase hanya mengirim beberapa email per jam. Pastikan Redirect URL sudah diisi (langkah A2). |
| Perubahan tidak muncul di situs | Pastikan **Tayang di situs** menyala, lalu refresh halaman dengan Ctrl+F5. |
| Situs terasa berat di HP lama | Kualitas grafis turun otomatis di perangkat lambat. Pengunjung juga bisa memakai **Versi teks**. |

## E. Pintasan keyboard untuk pengunjung

| Tombol | Fungsi |
| --- | --- |
| `Enter` | Masuk ke ruangan |
| `L` | Lampu kamar |
| `F` | Lampu kelap-kelip |
| `Esc` | Kembali |

Detail teknis untuk developer ada di [README.md](README.md).
