# Jeevana

Jeevana adalah aplikasi web AI-first Life Operating System yang dibangun dengan `Next.js 16`, `TypeScript`, `Tailwind CSS v4`, `Supabase`, dan integrasi `OpenAI` dengan fallback parser heuristik.

## Status Saat Ini

Codebase ini sudah melewati tahap scaffold awal dan sekarang memiliki fondasi operasional untuk:

- auth publik: `login`, `register`, `onboarding`, dan callback auth
- area terlindungi dengan route group `(protected)` dan refresh session via `src/proxy.ts`
- pipeline chat: `message -> memory retrieval -> OpenAI extraction/fallback heuristic -> validated record -> Supabase insert -> assistant confirmation`
- persistence domain awal untuk `activity`, `finance`, `reminder`, `messages`, `ai_events`, dan `memories`
- modul `Finance` operasional dengan ringkasan, filter, kategori pengeluaran, dan daftar transaksi
- `Memory Center` dengan search, filter, pin, edit, archive, dan delete
- admin observability untuk audit `ai_events`
- deploy target di Vercel dengan cron endpoint, security headers, dan CI

## Struktur Penting

- `src/app/`: route App Router, server actions, dan API routes
- `src/lib/ai/`: extractor heuristik, extractor AI, dan helper OpenAI
- `src/lib/dal/`: data access layer untuk auth, chat, memory, dan admin
- `src/lib/memory/`: derivasi dan retrieval memori
- `supabase/migrations/`: skema database dan migrasi SQL
- `docs/deployment/vercel.md`: panduan deployment yang diperbarui

## Menjalankan Lokal

1. Install dependency.
2. Salin nilai dari `.env.example` ke `.env.local`.
3. Isi env Supabase dan OpenAI sesuai environment aktif.
4. Jalankan migrasi SQL ke project Supabase target.
5. Jalankan development server.

```bash
npm install
npm run dev
```

Lalu buka `http://localhost:3000`.

## Environment Minimum

Env utama yang saat ini dipakai codebase:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` opsional
- `CRON_SECRET`

Catatan:

- `.env.example` hanya template struktur env dan bukan runtime env aktif.
- Codebase juga mendukung alias `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`, tetapi nama yang direkomendasikan tetap `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Verifikasi

Perintah verifikasi yang tersedia:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

## Dokumentasi Terkait

- `Documentation Index.md`: indeks pusat seluruh dokumentasi Markdown proyek
- `Implementation Status Matrix.md`: matriks status implementasi per modul terhadap blueprint produk
- `Web Application.md`: blueprint produk dan arsitektur
- `Diskusi Pengembangan Aplikasi Web & Deployment Ver.md`: histori keputusan awal
- `Progress Sprint Chat with Memory Retrieval.md`: progres sprint retrieval memori
- `Progress Sprint Memory Center Actions.md`: progres sprint aksi Memory Center
- `Progress Sprint Memory Discovery.md`: progres sprint search/filter dan retrieval yang lebih stabil
- `Progress Sprint Finance Module.md`: progres sprint aktivasi halaman Finance berbasis data nyata
- `Progress Audit Markdown Maintenance.md`: log audit dan pemeliharaan dokumentasi Markdown

## Catatan Audit Dokumentasi

`README.md` ini diperbarui pada `2026-06-29` karena sebelumnya masih berisi template default `create-next-app` dan tidak lagi mencerminkan kondisi proyek Jeevana yang aktual.
