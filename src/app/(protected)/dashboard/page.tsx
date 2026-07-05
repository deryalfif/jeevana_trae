import Link from "next/link";
import { formatDateTime, formatRupiah } from "@/lib/ai/extract";
import { getDashboardSnapshot } from "@/lib/dal/life-os";

export default async function DashboardPage() {
  const snapshot = await getDashboardSnapshot();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Dashboard</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
          Bento dashboard awal untuk membaca hidup pengguna secara cepat
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
          Kartu-kartu ini sudah membaca data nyata dari Supabase dan akan menjadi
          dasar untuk insight AI, life score, dan analitik lanjutan.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <article className="panel-card">
          <p className="section-label">Income</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.incomeThisMonth)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Pemasukan bulan berjalan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Expense</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatRupiah(snapshot.expenseThisMonth)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Pengeluaran bulan berjalan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Net</p>
          <h2
            className={`mt-3 text-3xl font-semibold ${
              snapshot.netThisMonth >= 0 ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {formatRupiah(snapshot.netThisMonth)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Posisi bersih bulan ini.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Activities</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.activityCountThisWeek}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Jumlah aktivitas 7 hari terakhir.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Reminders</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.upcomingReminders.length}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Reminder aktif terdekat.</p>
        </article>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="panel-card">
          <p className="section-label">Total Memories</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.totalMemories}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Memori aktif pengguna.</p>
          <div className="mt-3 flex gap-2">
            <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs text-sky-300">
              {snapshot.pinnedMemories} pinned
            </span>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
              {snapshot.aiGeneratedMemories} AI
            </span>
          </div>
        </article>
        <article className="panel-card">
          <p className="section-label">Top Expense Categories</p>
          <div className="mt-4 space-y-2">
            {snapshot.topExpenseCategories.length === 0 ? (
              <p className="text-sm text-slate-300">Belum ada data pengeluaran.</p>
            ) : (
              snapshot.topExpenseCategories.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm text-slate-300">{item.category}</span>
                  <span className="text-sm font-semibold text-white">
                    {formatRupiah(item.total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </article>
        <article className="panel-card">
          <p className="section-label">Activity Breakdown</p>
          <div className="mt-4 space-y-2">
            {snapshot.activityBreakdown.length === 0 ? (
              <p className="text-sm text-slate-300">Belum ada aktivitas minggu ini.</p>
            ) : (
              snapshot.activityBreakdown.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm text-slate-300">{item.category}</span>
                  <span className="text-sm font-semibold text-white">
                    {item.count}x
                  </span>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <article className="panel-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="section-label">Upcoming</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">
                Reminder Terdekat
              </h2>
            </div>
            <Link className="text-sm text-sky-300" href="/reminders">
              Buka modul
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            {snapshot.upcomingReminders.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada reminder aktif. Tambahkan lewat AI Chat.
              </p>
            ) : (
              snapshot.upcomingReminders.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">
                    {formatDateTime(item.dueAt)}
                  </p>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="section-label">Recent Feed</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">
                Event Terbaru
              </h2>
            </div>
            <Link className="text-sm text-sky-300" href="/life-feed">
              Buka feed
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            {snapshot.recentFeed.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada event. Kirim aktivitas pertama Anda dari halaman chat.
              </p>
            ) : (
              snapshot.recentFeed.map((item) => (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                    <span>{item.kind}</span>
                    <span>{formatDateTime(item.occurredAt)}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">{item.subtitle}</p>
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </main>
  );
}
