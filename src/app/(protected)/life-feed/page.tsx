import Link from "next/link";
import { formatDateTime } from "@/lib/ai/extract";
import { getFilteredLifeFeed } from "@/lib/dal/life-os";

type LifeFeedPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    kind?: string | string[];
    period?: string | string[];
  }>;
};

function pickSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) return value[0];
  return value;
}

const feedBadgeMap = {
  activity: "Aktivitas",
  finance: "Finance",
  reminder: "Reminder",
} as const;

export default async function LifeFeedPage({ searchParams }: LifeFeedPageProps) {
  const resolvedSearchParams = await searchParams;
  const kind = pickSingleValue(resolvedSearchParams?.kind);
  const period = pickSingleValue(resolvedSearchParams?.period);

  const snapshot = await getFilteredLifeFeed({
    query: pickSingleValue(resolvedSearchParams?.q),
    kind:
      kind === "activity" || kind === "finance" || kind === "reminder" || kind === "all"
        ? kind
        : undefined,
    period:
      period === "this-week" || period === "this-month" || period === "last-30-days" || period === "all"
        ? period
        : undefined,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Life Feed</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
          Kronologi hidup pengguna yang dibentuk dari percakapan
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
          Feed ini sudah membaca data nyata dari `activity_logs`, `finance_entries`,
          dan `reminders`, lalu menggabungkannya menjadi timeline yang bisa difilter
          dan dikelompokkan berdasarkan tanggal.
        </p>
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <form className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Cari event
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari judul atau deskripsi"
              defaultValue={snapshot.appliedFilters.query}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Jenis</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="kind"
              defaultValue={snapshot.appliedFilters.kind}
            >
              <option value="all">Semua jenis</option>
              <option value="activity">Aktivitas</option>
              <option value="finance">Finance</option>
              <option value="reminder">Reminder</option>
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
            <a className="button-secondary text-sm" href="/life-feed">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Periode: {snapshot.periodLabel}
          </span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-5">
        <article className="panel-card">
          <p className="section-label">Week</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.weeklyRecap.totalEvents}
          </h2>
          <p className="mt-1 text-xs text-slate-400">event minggu ini</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Activities</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.weeklyRecap.activities}
          </h2>
          <p className="mt-1 text-xs text-slate-400">aktivitas</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Finance</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.weeklyRecap.financeTransactions}
          </h2>
          <p className="mt-1 text-xs text-slate-400">transaksi</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Reminders</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.weeklyRecap.reminders}
          </h2>
          <p className="mt-1 text-xs text-slate-400">reminder</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Top</p>
          <h2 className="mt-2 text-sm font-semibold text-white truncate">
            {snapshot.weeklyRecap.topActivity ?? "-"}
          </h2>
          <p className="mt-1 text-xs text-slate-400">aktivitas teratas</p>
        </article>
      </section>

      <section className="space-y-6">
        {snapshot.groupedFeed.length === 0 ? (
          <div className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/4 p-6 text-sm leading-7 text-slate-300">
            Belum ada event di Life Feed. Kirim chat pertama Anda dari halaman{" "}
            <Link className="text-sky-300" href="/chat">
              AI Chat
            </Link>{" "}
            untuk mulai membangun timeline kehidupan.
          </div>
        ) : (
          snapshot.groupedFeed.map((group) => (
            <section key={group.date} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
                {group.dateLabel}
              </h2>
              {group.items.map((item) => (
                <article
                  key={`${item.kind}-${item.id}`}
                  className="rounded-[1.5rem] border border-white/10 bg-[var(--surface)] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)]"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                    <span
                      className={`rounded-full border px-3 py-1 ${
                        item.kind === "activity"
                          ? "border-sky-400/25 text-sky-300"
                          : item.kind === "finance"
                            ? "border-emerald-400/25 text-emerald-300"
                            : "border-amber-400/25 text-amber-300"
                      }`}
                    >
                      {feedBadgeMap[item.kind]}
                    </span>
                    <span>{formatDateTime(item.occurredAt)}</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-300">{item.subtitle}</p>
                </article>
              ))}
            </section>
          ))
        )}
      </section>
    </main>
  );
}
