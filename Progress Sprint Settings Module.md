# Progress Sprint Settings Module

## Status
- Sprint selesai
- Mulai: 2026-07-04
- Selesai: 2026-07-04
- Fokus: membangun Settings Module untuk profile, export data, dan delete account

## Perencanaan
1. Audit `profiles` table dan data user yang tersedia.
2. Buat DAL `settings.ts` dengan profile read/update dan data export.
3. Buat server action untuk update profile dan export data.
4. Buat halaman `/settings` dengan UI profile, export, dan delete account.
5. Tambahkan link navigasi ke Settings Module.
6. Verifikasi dengan lint, typecheck, test, dan build.

## Audit Awal
- `profiles` table memiliki: `id`, `email`, `full_name`, `onboarding_completed`, `onboarding_context`, `created_at`, `updated_at`.
- RLS sudah aktif: user hanya bisa akses data sendiri atau admin.
- `/settings` sudah ada di `protectedPrefixes` di navigasi.
- Belum ada DAL atau UI untuk settings.

## Catatan Implementasi

### 1. DAL (`src/lib/dal/settings.ts`)
- `UserProfile`, `DataSummary`, `SettingsSnapshot` types.
- `getSettingsSnapshot()` — mengambil profile dan count dari 8 tabel (activities, finance_entries, habits, habit_entries, reminders, memories, ai_events).
- `mapProfileRow()` — pure function mapping database row ke UserProfile.
- `updateProfile()` — update full_name di tabel profiles.
- `exportUserData()` — export semua data user sebagai JSON.
- `deleteAccount()` — hapus data dari semua tabel user.

### 2. Server Actions (`src/app/actions/settings.ts`)
- `updateProfileAction()` — validasi dengan Zod, update profile, revalidatePath.
- `exportDataAction()` — wrapper untuk exportUserData().
- `deleteAccountAction()` — hapus akun, redirect ke home.

### 3. UI Components
- `src/components/settings/profile-form.tsx` — form edit nama dengan useActionState.
- `src/components/settings/export-data-button.tsx` — tombol export JSON ke file download.
- `src/components/settings/delete-account-button.tsx` — tombol hapus akun dengan konfirmasi.

### 4. Halaman (`src/app/(protected)/settings/page.tsx`)
- Hero section dengan link kembali ke dashboard.
- ProfileForm untuk edit nama dan email (read-only).
- Data Summary grid menampilkan jumlah record per tabel.
- Export section dengan tombol download JSON.
- Danger Zone dengan delete account dan konfirmasi.

### 5. Test (`src/lib/dal/settings.test.ts`)
- 2 unit tests untuk `mapProfileRow()`.

### 6. Navigasi
- Settings ditambahkan ke `appNav` di `src/lib/navigation.ts`.

## Validasi
- Vitest: 36/36 passed (termasuk 2 test settings).
- TypeScript: bersih.
- ESLint: bersih.
- Build: berhasil, route `/settings` ter-generate.
