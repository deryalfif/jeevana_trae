# Progress Sprint Activities Module

## Status
- Sprint selesai
- Mulai: 2026-07-04
- Selesai: 2026-07-04
- Fokus: membangun Activities Module dari data `activity_logs` yang sudah hidup di pipeline chat AI

## Perencanaan
1. Audit schema `activity_logs` dan cara data masuk dari pipeline AI.
2. Buat DAL `activities.ts` dengan filter, ringkasan, dan breakdown kategori.
3. Buat halaman `/activities` dengan kartu metrik, filter, dan daftar aktivitas.
4. Tambahkan link navigasi ke Activities Module.
5. Tambahkan test untuk agregasi snapshot.
6. Verifikasi dengan lint, typecheck, test, dan build.

## Audit Awal
- Tabel `activity_logs` memiliki kolom: `id`, `user_id`, `source`, `title`, `category`, `note`, `duration_minutes`, `distance_km`, `happened_at`, `metadata`, `created_at`, `updated_at`.
- Data masuk dari chat AI via `persistStructuredRecord` di `src/lib/dal/life-os.ts` saat intent `activity` terdeteksi.
- Dashboard sudah membaca `activity_logs` untuk `activityCountThisWeek` dan `activityBreakdown`.
- Belum ada modul khusus untuk melihat, filter, dan menganalisis aktivitas.

## Catatan Implementasi
- DAL baru dibuat di `src/lib/dal/activities.ts` dengan:
  - `ActivityFilters` type: `query`, `category`, `period` (this-week, this-month, last-30-days, all)
  - `ActivityItem` type: `id`, `title`, `category`, `note`, `durationMinutes`, `distanceKm`, `source`, `happenedAt`
  - `ActivitySnapshot` type: ringkasan lengkap termasuk `totalActivities`, `thisWeekCount`, `thisMonthCount`, `averageDurationMinutes`, `totalDistanceKm`, `topCategories`, `availableCategories`, `recentActivities`
  - `getActivitiesSnapshot()`: async function untuk mengambil data dari Supabase
  - `buildActivitySnapshot()`: pure function untuk membangun snapshot dari baris data
  - `mapActivityRow()`: mapper dari baris database ke item UI
  - Filter berbasis URL (query, category, period)
- Halaman dibuat di `src/app/(protected)/activities/page.tsx` dengan:
  - Kartu metrik: Total, This Week, This Month, Avg Duration, Total Distance
  - Search & Filter form (query, kategori, periode)
  - Top Categories widget (top 6 kategori dengan count dan total durasi)
  - Highlights widget (rata-rata durasi, total jarak, perbandingan minggu vs bulan)
  - Recent Activities list dengan badge kategori, durasi, dan jarak
- Navigasi diperbarui di `src/lib/navigation.ts`: Activities ditambahkan ke `appNav`
- Test dibuat di `src/lib/dal/activities.test.ts` dengan 3 test:
  - `buildActivitySnapshot` menghitung ringkasan aktivitas
  - Filter query bekerja
  - `mapActivityRow` memetakan baris dengan benar

## Validasi
- `npm run lint` lulus
- `npm run typecheck` lulus
- `npm run test` lulus (28 tests, 11 files)
- `npm run build` lulus (route `/activities` muncul di output)

## Catatan Lanjutan
- Activities Module sekarang sudah operasional dan terhubung ke data nyata dari pipeline chat AI.
- Langkah berikutnya yang paling bernilai adalah `Finance Editing + Budget` (edit transaksi dari UI, target budget, tren perbandingan) atau `Habits Module` (dari schema ke UI: habit tracker, streak, completion).
