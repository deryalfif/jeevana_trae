import Link from "next/link";
import { formatDateTime } from "@/lib/ai/extract";
import { getActivitiesSnapshot } from "@/lib/dal/activities";
import { ActivityEntryActions } from "@/components/activities/activity-entry-actions";

type ActivitiesPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    category?: string | string[];
    period?: string | string[];
  }>;
};

function pickSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function formatDuration(minutes: number | null) {
  if (minutes == null) return "-";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining > 0 ? `${hours}j ${remaining}m` : `${hours}j`;
}

function formatDistance(km: number | null) {
  if (km == null) return "-";
  return `${km} km`;
}

export default async function ActivitiesPage({ searchParams }: ActivitiesPageProps) {
  const resolvedSearchParams = await searchParams;
  const period = pickSingleValue(resolvedSearchParams?.period);

  const snapshot = await getActivitiesSnapshot({
    query: pickSingleValue(resolvedSearchParams?.q),
    category: pickSingleValue(resolvedSearchParams?.category),
    period:
      period === "this-week" || period === "this-month" || period === "last-30-days" || period === "all"
        ? period
        : undefined,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Activities</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Modul aktivitas untuk membaca, menganalisis, dan mengelola catatan aktivitas pengguna
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Aktivitas yang dicatat lewat AI Chat akan muncul di sini beserta durasi, jarak, dan
          kategorinya. Filter berbasis URL dipakai agar pencarian tetap sederhana serta shareable.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/chat">
            Catat aktivitas lewat chat
          </Link>
          <Link className="button-secondary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <article className="panel-card">
          <p className="section-label">Total</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalActivities}</h2>
          <p className="mt-2 text-sm text-slate-300">Semua aktivitas tercatat.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">This Week</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.thisWeekCount}</h2>
          <p className="mt-2 text-sm text-slate-300">Aktivitas 7 hari terakhir.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">This Month</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.thisMonthCount}</h2>
          <p className="mt-2 text-sm text-slate-300">Aktivitas bulan berjalan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Avg Duration</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatDuration(snapshot.averageDurationMinutes)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Rata-rata durasi aktivitas.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Total Distance</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {formatDistance(snapshot.totalDistanceKm)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Total jarak tempuh.</p>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Temukan aktivitas dan pola lebih cepat
        </h2>
        <form className="mt-6 grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Cari aktivitas
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari judul, kategori, atau catatan"
              defaultValue={snapshot.appliedFilters.query}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Kategori
            </span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="category"
              defaultValue={snapshot.appliedFilters.category}
            >
              <option value="">Semua kategori</option>
              {snapshot.availableCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Periode</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="period"
              defaultValue={snapshot.appliedFilters.period}
            >
              <option value="all">Semua waktu</option>
              <option value="this-week">Minggu ini</option>
              <option value="this-month">Bulan ini</option>
              <option value="last-30-days">30 hari terakhir</option>
            </select>
          </label>
          <div className="flex items-end gap-3">
            <button className="button-primary text-sm" type="submit">
              Terapkan
            </button>
            <a className="button-secondary text-sm" href="/activities">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil filter: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Periode: {snapshot.periodLabel}
          </span>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="panel-card">
          <p className="section-label">Top Categories</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            Kategori aktivitas yang paling sering
          </h2>
          <div className="mt-6 space-y-3">
            {snapshot.topCategories.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada aktivitas yang cukup untuk diringkas.
              </p>
            ) : (
              snapshot.topCategories.map((item) => (
                <article
                  key={item.category}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{item.category}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                        {item.count} aktivitas
                      </p>
                    </div>
                    <strong className="text-lg text-white">
                      {formatDuration(item.totalDuration)}
                    </strong>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Highlights</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            Sorotan statistik aktivitas
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Rata-rata durasi
              </p>
              <h3 className="mt-3 text-2xl font-semibold text-white">
                {formatDuration(snapshot.averageDurationMinutes)}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Durasi rata-rata dari semua aktivitas yang memiliki data durasi.
              </p>
            </article>
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Total jarak
              </p>
              <h3 className="mt-3 text-2xl font-semibold text-white">
                {formatDistance(snapshot.totalDistanceKm)}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Akumulasi jarak tempuh dari semua aktivitas yang mencatat jarak.
              </p>
            </article>
            <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4 sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                Minggu ini vs bulan ini
              </p>
              <div className="mt-3 flex gap-6">
                <div>
                  <h3 className="text-2xl font-semibold text-white">{snapshot.thisWeekCount}</h3>
                  <p className="text-sm text-slate-300">minggu ini</p>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold text-white">{snapshot.thisMonthCount}</h3>
                  <p className="text-sm text-slate-300">bulan ini</p>
                </div>
              </div>
            </article>
          </div>
        </article>
      </section>

      <section className="panel-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-label">Recent Activities</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Daftar aktivitas terbaru
            </h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300">
            {snapshot.periodLabel}
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {snapshot.recentActivities.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-6">
              <h3 className="text-lg font-semibold text-white">Belum ada aktivitas yang tampil</h3>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                Kirim aktivitas seperti &quot;lari pagi 5km 45 menit&quot; atau &quot;rapat tim 1 jam&quot;
                melalui AI Chat untuk mulai mengisi modul Activities ini.
              </p>
              <Link className="button-primary mt-5 inline-flex text-sm" href="/chat">
                Buka AI Chat
              </Link>
            </div>
          ) : (
            snapshot.recentActivities.map((activity) => (
              <article
                key={activity.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                      <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-sky-200">
                        {activity.category}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                        {activity.source}
                      </span>
                    </div>
                    <h3 className="mt-3 font-semibold text-white">{activity.title}</h3>
                    {activity.note ? (
                      <p className="mt-2 text-sm text-slate-300">{activity.note}</p>
                    ) : null}
                    <p className="mt-2 text-sm text-slate-300">
                      {formatDateTime(activity.happenedAt)}
                    </p>
                  </div>
                  <div className="shrink-0 flex gap-4 text-left lg:text-right">
                    {activity.durationMinutes != null ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                          Durasi
                        </p>
                        <strong className="text-lg text-white">
                          {formatDuration(activity.durationMinutes)}
                        </strong>
                      </div>
                    ) : null}
                    {activity.distanceKm != null ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                          Jarak
                        </p>
                        <strong className="text-lg text-white">
                          {formatDistance(activity.distanceKm)}
                        </strong>
                      </div>
                    ) : null}
                  </div>
                </div>
                <ActivityEntryActions
                  entryId={activity.id}
                  title={activity.title}
                  category={activity.category}
                  note={activity.note}
                  durationMinutes={activity.durationMinutes}
                  distanceKm={activity.distanceKm}
                  happenedAt={activity.happenedAt}
                />
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
