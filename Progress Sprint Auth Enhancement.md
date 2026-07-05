# Progress Sprint Auth Enhancement

## Status
- Sprint selesai
- Mulai: 2026-07-04
- Selesai: 2026-07-04
- Fokus: menambahkan forgot/reset password dan Google OAuth ke modul auth

## Perencanaan
1. Audit auth saat ini: login, register, magic link, onboarding.
2. Tambahkan server action `sendPasswordReset` untuk forgot password.
3. Buat halaman `/forgot-password` dengan form email.
4. Buat halaman `/reset-password` untuk set password baru.
5. Tambahkan server action `signInWithGoogle` untuk Google OAuth.
6. Update halaman login dengan tombol Google OAuth dan link forgot password.
7. Verifikasi dengan lint, typecheck, test, dan build.

## Audit Awal
- Auth sudah punya: `signInWithPassword`, `signUpWithPassword`, `sendMagicLink`, `completeOnboarding`, `signOut`.
- Tidak ada forgot password flow.
- Tidak ada reset password page.
- Tidak ada Google OAuth.
- Login page sudah punya panel Email/Password dan Magic Link.

## Catatan Implementasi
- Server actions baru ditambahkan di `src/app/actions/auth.ts`:
  - `sendPasswordReset()`: mengirim email reset password via `supabase.auth.resetPasswordForEmail()` dengan redirect ke `/reset-password`
  - `resetPassword()`: validasi password baru dan konfirmasi, update via `supabase.auth.updateUser()`, redirect ke `/dashboard`
  - `signInWithGoogle()`: inisiasi OAuth flow via `supabase.auth.signInWithOAuth({ provider: "google" })` dengan redirect ke `/onboarding`
- Halaman baru:
  - `src/app/(auth)/forgot-password/page.tsx`: form email untuk request reset password
  - `src/app/(auth)/reset-password/page.tsx`: form password baru dan konfirmasi
- Halaman yang diperbarui:
  - `src/app/(auth)/login/page.tsx`: ditambah tombol Google OAuth (dengan SVG icon), link "Lupa password?" di bawah field password
  - `src/app/(auth)/register/page.tsx`: ditambah tombol "Daftar dengan Google"
- Google OAuth button menggunakan SVG inline untuk icon Google (4 warna khas Google)

## Validasi
- `npm run lint` lulus (0 errors, 0 warnings)
- `npm run typecheck` lulus
- `npm run test` lulus (32 tests, 13 files)
- `npm run build` lulus (route `/forgot-password` dan `/reset-password` muncul di output)

## Catatan Lanjutan
- Auth sekarang sudah mendukung 4 metode login: email/password, magic link, Google OAuth, dan forgot/reset password.
- Google OAuth memerlukan konfigurasi provider di Supabase Dashboard (Authentication > Providers > Google) untuk bisa berfungsi di production.
- Reset password flow memerlukan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` yang valid agar email reset bisa terkirim.
- Langkah berikutnya yang paling bernilai adalah `Calendar Module` (visualisasi timeline) atau `Settings Module` (profile, privacy, export).
