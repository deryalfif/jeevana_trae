# Implementation Status Matrix

## Tujuan

Dokumen ini merangkum status implementasi modul Jeevana terhadap blueprint produk yang didefinisikan di `Web Application.md`. Gunakan file ini untuk melihat dengan cepat modul mana yang sudah operasional, mana yang baru sebagian hidup, dan mana yang masih berupa rencana.

## Legenda Status

- `Implemented`: sudah punya alur utama yang hidup dan terhubung ke data atau perilaku nyata.
- `Partial`: sudah punya fondasi route, data layer, atau sebagian alur, tetapi belum memenuhi cakupan modul yang direncanakan.
- `Planned`: belum memiliki implementasi modul nyata di codebase saat ini.

## Matriks Modul

| Modul | Status | Bukti Implementasi Saat Ini | Gap Utama |
| --- | --- | --- | --- |
| Landing / App Shell | Implemented | `src/app/page.tsx`, `src/app/layout.tsx`, navigasi dasar dan shell aplikasi sudah ada | Belum ada segmentasi marketing yang lebih lengkap |
| Authentication | Implemented | Route `login`, `register`, `forgot-password`, `reset-password`, magic link, callback auth, helper Supabase, server actions auth, dan Google OAuth sudah ada | Belum ada verifikasi email wajib, profile edit, dan role-based access |
| Onboarding | Implemented | `src/app/(auth)/onboarding/page.tsx`, enforcement onboarding di server layer, dan penyimpanan context awal sudah aktif | Belum ada wizard multi-step dan personalisasi lanjutan |
| AI Chat | Implemented | `src/app/(protected)/chat/page.tsx`, `src/app/actions/chat.ts`, `src/lib/dal/life-os.ts`, `src/lib/ai/ai-extract.ts` | Belum ada voice input, chat history lanjutan, dan edit hasil AI |
| Memory Retrieval | Implemented | `src/lib/memory/retrieve.ts`, `memoryContext` dikirim ke extractor, metadata retrieval dicatat di `ai_events/messages`; sekarang termasuk TF-IDF boost dengan `buildIdfMap()` dan `computeTfidfBoost()` untuk bobot term yang lebih baik | Masih heuristic; bisa ditingkatkan dengan embedding vector search |
| Life Feed | Implemented | `src/app/(protected)/life-feed/page.tsx` sekarang mendukung filter berbasis URL (query, kind, period), grouping by date, weekly recap, dan badge warna per jenis event | Recap lintas minggu dan summary otomatis belum ada |
| Dashboard | Implemented | `src/app/(protected)/dashboard/page.tsx`, `getDashboardSnapshot()` membaca income, expense, net position, top expense categories, activity breakdown, memories count, upcoming reminders, dan recent feed | Life score, insight AI, tren mingguan/bulanan, dan widget lanjutan belum ada |
| Finance Module | Implemented | `src/app/(protected)/finance/page.tsx` kini membaca `src/lib/dal/finance.ts` untuk ringkasan, filter, kategori pengeluaran, highlight nilai terbesar, tren bulanan 6 bulan, daftar transaksi dari `finance_entries`, edit/hapus transaksi via server action, dan budget server-side per kategori di tabel `finance_budgets` | Belum ada analytics tren budget dari bulan ke bulan |
| Reminders Module | Implemented | `src/app/(protected)/reminders/page.tsx`, `src/lib/dal/reminders.ts`, dan `src/app/actions/reminders.ts` kini menghadirkan list reminder nyata, filter, aksi complete/cancel/reschedule, serta ringkasan overdue dan completed dari tabel `reminders` | Belum ada recurring workflow penuh, execution log terpisah, atau pengiriman notifikasi aktual |
| Memory Center | Implemented | Route `memory-center`, snapshot DAL, search/filter, pin, edit, archive, delete, restore archive, derivasi memori, dan audit log perubahan (created, updated, pinned, unpinned, archived, restored, deleted) sudah aktif | Belum ada semantic retrieval tools atau bulk actions |
| Admin / Observability | Partial | `src/app/(protected)/admin/page.tsx`, `src/lib/dal/admin.ts` menampilkan `ai_events`, fallback mix, latency, failures | Belum ada user management, subscription, revenue, feedback, atau system logs yang lebih luas |
| Cron / Background Jobs | Partial | `api/cron/daily-summary`, `api/cron/reminder-dispatch`, `vercel.json`, dan `CRON_SECRET` sudah ada | Job masih ringan/stub; belum ada queue worker atau summary enrichment penuh |
| Deployment / CI | Implemented | `docs/deployment/vercel.md`, `vercel.json`, `next.config.ts`, `.github/workflows/ci.yml`, Playwright dan Vitest config | Belum ada environment production yang terkonfirmasi hidup di dokumen ini |
| Life Logs | Implemented | `src/app/(protected)/life-logs/page.tsx`, `src/lib/dal/life-logs.ts` menampilkan indeks data hidup lintas domain (activity, finance, habit, reminder, memory, ai-event), domain summary, search/filter berbasis URL, timeline terpadu, dan export semua data per domain sebagai JSON | Belum ada bulk actions |
| Activities Module | Implemented | `src/app/(protected)/activities/page.tsx`, `src/lib/dal/activities.ts` menampilkan ringkasan aktivitas, filter berbasis URL (query, kategori, periode), top categories, highlights durasi/jarak, daftar aktivitas terbaru, dan edit/hapus aktivitas via server action | Belum ada analytics tren yang lebih dalam |
| Habits Module | Implemented | `src/app/(protected)/habits/page.tsx`, `src/lib/dal/habits.ts` menampilkan daftar habit aktif dan arsip, streak calculation, completion tracking, create/edit/complete/archive/restore via server action | Belum ada target per kategori dan analytics tren kebiasaan |
| Insights Module | Implemented | `src/app/(protected)/insights/page.tsx`, `src/lib/dal/insights.ts` menampilkan Life Balance Score, domain health (Finance, Activities, Habits, Reminders), insight cards, weekly trends, dan summary lintas domain | Belum ada insight AI yang lebih dalam dan rekomendasi otomatis |
| Calendar | Implemented | `src/app/(protected)/calendar/page.tsx`, `src/lib/dal/calendar.ts` menampilkan kalender bulanan dengan dot indicator event, navigasi bulan, detail hari, dan agregasi reminder/aktivitas per tanggal | Belum ada drag-drop event, integrasi Google Calendar, dan reminder otomatis dari kalender |
| Settings | Implemented | `src/app/(protected)/settings/page.tsx`, `src/lib/dal/settings.ts`, `src/app/actions/settings.ts` menampilkan profile read/edit, notification preferences (server-side di tabel `user_preferences`), privacy settings, data summary per tabel, export semua data sebagai JSON, dan delete account dengan konfirmasi | Belum ada 2FA, email change, atau avatar upload |
| Payment / Subscription | Planned | Sengaja ditunda sesuai preferensi proyek | Dikerjakan pada tahap akhir |

## Ringkasan Arsitektural

- Area yang paling matang saat ini: `auth`, `onboarding`, `AI chat`, `memory retrieval`, `Memory Center`, `life feed`, `dashboard`, `activities`, `habits`, `insights`, `calendar`, `finance`, `reminders`, `settings`, `life logs`, `deployment`, dan `CI`.
- Area yang baru naik menjadi operasional di UI: `life logs`.
- Area yang masih dominan blueprint: `payment`.
- Finance Module diperkaya dengan tren bulanan 6 bulan.
- Settings Module diperkaya dengan notification preferences dan privacy settings (localStorage).

## Prioritas Implementasi Berikutnya

1. Tambahkan `bulk actions` ke modul Life Logs.
2. Upgrade `Memory Retrieval` dari heuristic ke `embedding vector search`.
3. Tambahkan `2FA`, `email change`, atau `avatar upload` ke modul Settings.
4. Tambahkan `analytics tren budget` dari bulan ke bulan ke modul Finance.

## Catatan Audit

- Matriks ini dibuat pada `2026-06-29` berdasarkan perbandingan antara `Web Application.md`, struktur route `src/app/`, data layer aktif, dan log sprint yang sudah diaudit ulang.
- Dokumen ini harus diperbarui setiap kali ada modul yang berubah status dari `Planned` ke `Partial` atau dari `Partial` ke `Implemented`.
- Pada putaran sprint Finance tanggal `2026-06-29`, status `Finance Module` dinaikkan ke `Implemented` karena route finance tidak lagi placeholder dan sudah membaca data nyata pengguna secara operasional.
- Pada putaran sprint Reminders tanggal `2026-07-04`, status `Reminders Module` dinaikkan ke `Implemented` karena route reminder tidak lagi placeholder dan sudah mendukung filter serta aksi operasional inti.
- Pada putaran sprint Dashboard Enrichment tanggal `2026-07-04`, status `Dashboard` dinaikkan ke `Implemented` karena dashboard sekarang menampilkan net position, top expense categories, activity breakdown, memories count, dan data real-time dari Supabase.
- Pada putaran sprint Activities Module tanggal `2026-07-04`, status `Activities Module` dinaikkan dari `Planned` ke `Implemented` karena route activities tidak lagi placeholder dan sudah membaca data nyata `activity_logs` secara operasional dengan filter, ringkasan, dan breakdown kategori.
- Pada putaran sprint Finance Editing + Budget tanggal `2026-07-04`, fitur edit/hapus transaksi dan budget tracking ditambahkan ke `Finance Module` yang sudah `Implemented`.
- Pada putaran sprint Habits Module tanggal `2026-07-04`, status `Habits Module` dinaikkan dari `Planned` ke `Implemented` karena route habits tidak lagi placeholder dan sudah mendukung CRUD penuh, streak calculation, dan completion tracking.
- Pada putaran sprint Insights Module tanggal `2026-07-04`, status `Insights Module` dinaikkan dari `Planned` ke `Implemented` karena route insights tidak lagi placeholder dan sudah menampilkan Life Balance Score, domain health, insight cards, dan weekly trends lintas domain.
- Pada putaran sprint Life Feed Enhancement tanggal `2026-07-04`, fitur filter, grouping by date, dan weekly recap ditambahkan ke `Life Feed` yang sudah `Implemented`.
- Pada putaran sprint Auth Enhancement tanggal `2026-07-04`, status `Authentication` dinaikkan dari `Partial` ke `Implemented` karena auth sekarang mendukung 4 metode login: email/password, magic link, Google OAuth, dan forgot/reset password. Row `Forgot / Reset Password` dan `Google OAuth` dihapus dari matriks karena sudah tercakup dalam modul `Authentication`.
- Pada putaran sprint Calendar Module tanggal `2026-07-04`, status `Calendar` dinaikkan dari `Planned` ke `Implemented` karena route calendar tidak lagi placeholder dan sudah menampilkan kalender bulanan dengan dot indicator event, navigasi bulan, detail hari, dan agregasi reminder/aktivitas per tanggal.
- Pada putaran sprint Settings Module tanggal `2026-07-04`, status `Settings` dinaikkan dari `Planned` ke `Implemented` karena route settings tidak lagi placeholder dan sudah mendukung profile read/edit, data summary, export JSON, dan delete account dengan konfirmasi.
- Pada putaran sprint Life Logs Module tanggal `2026-07-05`, status `Life Logs` dinaikkan dari `Planned` ke `Implemented` karena route life-logs tidak lagi placeholder dan sudah menampilkan indeks data hidup lintas domain (6 jenis: activity, finance, habit, reminder, memory, ai-event) dengan domain summary, search/filter, dan timeline terpadu.
- Pada putaran sprint Finance Analytics Enhancement tanggal `2026-07-05`, tren bulanan 6 bulan ditambahkan ke `Finance Module` yang sudah `Implemented` dengan visualisasi bar chart horizontal per bulan dan net position.
- Pada putaran sprint Notification Preferences tanggal `2026-07-05`, notification preferences dan privacy settings ditambahkan ke `Settings Module` dengan 6 toggle (4 notifikasi + 2 privasi) menggunakan localStorage.
- Pada putaran sprint Semantic Retrieval tanggal `2026-07-05`, `Memory Retrieval` diperkaya dengan TF-IDF scoring (`buildIdfMap()`, `computeTfidfBoost()`) dan `Memory Center` dilengkapi audit log perubahan memori (created, updated, pinned, unpinned, archived, deleted) yang disimpan di `ai_events`.
- Pada putaran batch fixes tanggal `2026-07-05`, 4 gap diselesaikan: Activities Module mendapat edit/hapus, Habits Module mendapat edit habit, Life Logs mendapat export per domain sebagai JSON, dan Memory Center mendapat restore archive.
- Pada putaran server persistence tanggal `2026-07-05`, tabel `finance_budgets` dan `user_preferences` dibuat di Supabase. Budget tracking dipindahkan dari localStorage ke server-side, dan notification preferences dipindahkan dari localStorage ke server-side.
