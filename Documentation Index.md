# Documentation Index

## Tujuan

Dokumen ini adalah indeks pusat untuk seluruh file Markdown penting di proyek Jeevana. Gunakan file ini sebagai pintu masuk utama agar dokumentasi operasional, blueprint, histori percakapan, dan progres sprint tetap mudah ditemukan serta tidak saling tertukar konteksnya.

## Cara Pakai

1. Mulai dari `README.md` untuk status proyek, setup lokal, dan peta singkat.
2. Gunakan indeks ini untuk memilih dokumen berdasarkan tujuan: operasional, arsitektur, histori, atau progres sprint.
3. Setelah sprint atau audit baru selesai, perbarui indeks ini dan `Progress Audit Markdown Maintenance.md`.

## Dokumen Operasional

- `README.md`
  - Fungsi: ringkasan proyek, setup lokal, env minimum, dan perintah verifikasi.
  - Status: aktif dan sudah diaudit ulang pada `2026-06-29`.

- `docs/deployment/vercel.md`
  - Fungsi: panduan deployment, env Vercel, cron, rollback, dan checklist verifikasi.
  - Status: aktif dan sudah disinkronkan dengan pipeline chat serta status Memory Center.

- `Progress Audit Markdown Maintenance.md`
  - Fungsi: log audit dokumentasi, temuan drift, tindakan koreksi, dan rencana pemeliharaan berikutnya.
  - Status: aktif dan harus terus diperbarui setiap kali ada audit atau restrukturisasi dokumentasi.

- `Implementation Status Matrix.md`
  - Fungsi: matriks status implementasi modul terhadap blueprint produk dan route/data layer yang benar-benar ada.
  - Status: aktif; dipakai untuk membaca snapshot kematangan modul tanpa harus menelusuri semua log sprint.

## Blueprint Produk dan Arsitektur

- `Web Application.md`
  - Fungsi: blueprint produk Jeevana, filosofi AI-first, arsitektur informasi, requirement teknis, dan catatan implementasi.
  - Status: dokumen acuan strategis; kini memiliki bagian `IMPLEMENTATION STATUS UPDATE` untuk menjembatani blueprint dengan repo aktual.

## Aturan Kerja Agen

- `AGENTS.md`
  - Fungsi: aturan workspace yang harus selalu dipatuhi agen.
  - Status: aktif; saat ini menegaskan kewaspadaan terhadap perubahan Next.js.

- `CLAUDE.md`
  - Fungsi: delegasi langsung ke `AGENTS.md`.
  - Status: aktif dan minimal.

## Histori Percakapan dan Analisis

- `Diskusi Pengembangan Aplikasi Web & Deployment Ver.md`
  - Fungsi: histori diskusi awal arsitektur, deployment Vercel, dan fondasi implementasi pertama.
  - Status: historis; tidak merepresentasikan status repo terkini tanpa membaca catatan audit di bagian akhir.

- `Analisis & Lanjutkan Proyek Aplikasi Web.md`
  - Fungsi: log kelanjutan implementasi dari integrasi OpenAI, observability admin, hingga pembentukan Memory Center.
  - Status: historis dan tetap relevan untuk melacak urutan keputusan sprint.

- `Analisis dan Lanjutkan Proyek Aplikasi Web.md`
  - Fungsi: log lanjutan sprint `memory discovery`.
  - Status: historis; merupakan file `.md` terbaru secara modifikasi, tetapi sesi berakhir sebelum ringkasan akhir tertulis penuh. Gunakan addendum audit di bagian akhir sebagai penjelas konteks.

## Progres Sprint

- `Progress Sprint Chat with Memory Retrieval.md`
  - Fungsi: progres sprint integrasi retrieval memori ke jalur chat.
  - Status: selesai dan sudah diaudit ulang; menjelaskan retrieval server-side, pengiriman konteks ke extractor AI, dan audit metadata retrieval.

- `Progress Sprint Memory Center Actions.md`
  - Fungsi: progres sprint aksi operasional Memory Center.
  - Status: selesai dan sudah diaudit ulang; mencakup pin, edit, archive, delete, dan migrasi `archived_at`.

- `Progress Sprint Memory Discovery.md`
  - Fungsi: progres sprint pencarian, filter, dan penguatan retrieval memori.
  - Status: selesai dan sudah diaudit ulang; ini adalah progres sprint terbaru untuk domain memori.

- `Progress Sprint Finance Module.md`
  - Fungsi: progres sprint aktivasi modul Finance dari placeholder menjadi halaman operasional berbasis data nyata.
  - Status: selesai; merekam audit data finance, implementasi snapshot server-side, dan verifikasi awal modul.

## Prioritas Baca Berdasarkan Kebutuhan

- Untuk memahami status proyek saat ini:
  - `README.md`
  - `docs/deployment/vercel.md`
  - `Implementation Status Matrix.md`
  - `Progress Audit Markdown Maintenance.md`

- Untuk memahami arah produk:
  - `Web Application.md`

- Untuk memahami sejarah keputusan teknis:
  - `Diskusi Pengembangan Aplikasi Web & Deployment Ver.md`
  - `Analisis & Lanjutkan Proyek Aplikasi Web.md`
  - `Analisis dan Lanjutkan Proyek Aplikasi Web.md`

- Untuk memahami kemajuan fitur memori:
  - `Progress Sprint Chat with Memory Retrieval.md`
  - `Progress Sprint Memory Center Actions.md`
  - `Progress Sprint Memory Discovery.md`

- Untuk memahami aktivasi modul Finance:
  - `Implementation Status Matrix.md`
  - `Progress Sprint Finance Module.md`

## Aturan Pemeliharaan

- Jangan menulis ulang dokumen historis sebagai seolah-olah itu status terbaru; tambahkan addendum audit bila perlu.
- Jika ada sprint baru, buat atau perbarui file progres sprint yang relevan lalu tautkan dari dokumen ini.
- Jika ada perubahan besar pada deployment, auth, chat pipeline, atau Memory Center, sinkronkan `README.md`, `docs/deployment/vercel.md`, dan `Progress Audit Markdown Maintenance.md`.
- Gunakan nama file ini sebagai indeks utama lintas dokumen dan pertahankan urutan kategori agar tetap mudah dipindai.

## Riwayat Indeks

- `2026-06-29`: indeks pusat dokumentasi dibuat untuk menyatukan dokumen operasional, blueprint, histori, dan progres sprint setelah audit Markdown menyeluruh.
