# Deployment Jeevana di Vercel

## Ringkasan

Project ini menggunakan `Next.js App Router` dan ditujukan untuk berjalan secara native di Vercel. Konfigurasi dasar deployment saat ini ada di `vercel.json`, `next.config.ts`, `src/proxy.ts`, dan workflow CI di `.github/workflows/ci.yml`.

## Environment Variables

Isi variabel berikut di Vercel untuk environment `Development`, `Preview`, dan `Production`:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` opsional
- `CRON_SECRET`
- `SENTRY_DSN`

Jangan simpan secret ke dalam repository. Gunakan `.env.example` hanya sebagai referensi struktur.
Untuk development lokal, salin nilainya ke `.env.local` karena Next.js tidak membaca `.env.example` sebagai runtime env aktif.

Alias yang juga didukung codebase saat ini:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_PROJECT_ID`

Walau alias di atas terbaca oleh aplikasi, format yang direkomendasikan tetap `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Alur Deploy

1. Push branch ke Git provider.
2. Pastikan workflow CI lulus: lint, typecheck, unit test, build, dan E2E.
3. Vercel membuat `Preview Deployment` untuk validasi manual.
4. Setelah diverifikasi, merge ke branch utama untuk memicu deployment production.

## Auth dan Onboarding

- Route publik utama: `/login`, `/register`, `/onboarding`, dan `/auth/callback`.
- Area inti aplikasi berada di route group `(protected)` dan divalidasi di server agar user yang belum selesai onboarding diarahkan ke `/onboarding`.
- `proxy.ts` dipakai untuk refresh session Supabase, tetapi otorisasi final tetap harus divalidasi lagi di server component, route handler, atau server action.

## Chat MVP

- Jalur yang aktif saat ini: `message -> memory retrieval -> OpenAI extraction/fallback heuristic -> validated record -> Supabase insert -> derived memory -> assistant confirmation`.
- Intent yang sudah didukung: `activity`, `expense`, `income`, dan `reminder`.
- Record turunan saat ini ditulis ke `activity_logs`, `finance_entries`, `reminders`, `messages`, `ai_events`, dan `memories`.
- Jika `OPENAI_API_KEY` belum tersedia atau respons model gagal divalidasi, sistem otomatis turun ke parser heuristik.

## Memory Center

- Route `memory-center` sudah aktif di area terlindungi.
- Halaman ini sudah mendukung `search`, `filter`, `pin`, `edit`, `archive`, dan `delete`.
- Retrieval chat hanya memakai memori aktif; memori yang sudah diarsipkan tidak lagi dipakai sebagai konteks.
- Fitur arsip memerlukan migrasi `supabase/migrations/20260627_000002_memory_archiving.sql` sudah diterapkan ke database target.

## Admin Observability

- Route `/admin` saat ini berfungsi sebagai panel observability awal.
- Panel membaca `ai_events` untuk menampilkan total event, komposisi `ai` vs `heuristic`, latency rata-rata, intent mix, dan failure terbaru.
- Akses route ini tetap harus dilindungi role `admin` atau `super_admin`.

## Rollback

1. Buka project di dashboard Vercel.
2. Masuk ke tab `Deployments`.
3. Pilih deployment stabil sebelumnya.
4. Gunakan aksi `Promote to Production` untuk rollback cepat.

## Cron dan Job

- `/api/cron/daily-summary` dipakai untuk memicu ringkasan harian.
- `/api/cron/reminder-dispatch` dipakai untuk dispatcher reminder ringan.

Kedua endpoint dilindungi oleh `CRON_SECRET`. Untuk pekerjaan AI yang berat, trigger dari cron sebaiknya diteruskan ke queue atau worker async.

## Checklist Verifikasi

- Semua route utama dapat diakses tanpa error `404` atau `500`.
- Header keamanan aktif di response production.
- Analytics dan Speed Insights menerima data.
- Endpoint health check `GET /api/health` mengembalikan status `ok`.
- Cron production berjalan sesuai jadwal dan tidak menduplikasi pekerjaan.
- Alur auth dan onboarding tidak loop redirect.
- Chat tetap berjalan baik saat OpenAI aktif maupun saat fallback heuristik dipakai.
- Memory Center hanya menampilkan memori aktif dan filter bekerja sesuai querystring.

## Catatan Audit Dokumentasi

Dokumen ini diaudit ulang pada `2026-06-29` karena bagian `Chat MVP` sebelumnya masih menggambarkan pipeline heuristik lama dan belum mencerminkan retrieval memori maupun fallback OpenAI yang sudah aktif di codebase.
