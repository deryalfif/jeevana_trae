import Link from "next/link";
import { formatDateTime } from "@/lib/ai/extract";
import { getLifeLogsSnapshot, type LifeLogKind } from "@/lib/dal/life-logs";
import { ExportDomainButton } from "@/components/life-logs/export-domain-button";

type LifeLogsPageProps = {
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

const kindBadgeMap: Record<LifeLogKind, { label: string; className: string }> = {
  activity: { label: "Aktivitas", className: "border-sky-400/25 text-sky-300" },
  finance: { label: "Finance", className: "border-emerald-400/25 text-emerald-300" },
  habit: { label: "Habit", className: "border-violet-400/25 text-violet-300" },
  reminder: { label: "Reminder", className: "border-amber-400/25 text-amber-300" },
  memory: { label: "Memori", className: "border-rose-400/25 text-rose-300" },
  "ai-event": { label: "AI Event", className: "border-cyan-400/25 text-cyan-300" },
};

const validKinds: LifeLogKind[] = [
  "activity",
  "finance",
  "habit",
  "reminder",
  "memory",
  "ai-event",
];

export default async function LifeLogsPage({ searchParams }: LifeLogsPageProps) {
  const resolvedSearchParams = await searchParams;
  const kind = pickSingleValue(resolvedSearchParams?.kind);
  const period = pickSingleValue(resolvedSearchParams?.period);

  const snapshot = await getLifeLogsSnapshot({
    query: pickSingleValue(resolvedSearchParams?.q),
    kind:
      kind && (validKinds.includes(kind as LifeLogKind) || kind === "all")
        ? (kind as LifeLogKind | "all")
        : undefined,
    period:
      period === "this-week" ||
      period === "this-month" ||
      period === "last-30-days" ||
      period === "all"
        ? period
        : undefined,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Life Logs</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
          Indeks data hidup lintas domain
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
          Semua data Anda dari aktivitas, keuangan, habit, reminder, memori, dan AI events
          tergabung dalam satu indeks yang bisa dicari dan difilter.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
          <Link className="button-secondary text-sm" href="/life-feed">
            Life Feed
          </Link>
          <ExportDomainButton />
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {snapshot.domainSummary.map((domain) => (
          <article key={domain.kind} className="panel-card text-center">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
              {domain.label}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {domain.count}
            </h2>
          </article>
        ))}
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <form className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Cari
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari judul atau deskripsi"
              defaultValue={snapshot.appliedFilters.query}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Domain
            </span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="kind"
              defaultValue={snapshot.appliedFilters.kind}
            >
              <option value="all">Semua domain</option>
              <option value="activity">Aktivitas</option>
              <option value="finance">Finance</option>
              <option value="habit">Habit</option>
              <option value="reminder">Reminder</option>
              <option value="memory">Memori</option>
              <option value="ai-event">AI Event</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Periode
            </span>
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
            <a className="button-secondary text-sm" href="/life-logs">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Total: {snapshot.totalEntries}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            {snapshot.periodLabel}
          </span>
        </div>
      </section>

      <section className="space-y-4">
        {snapshot.entries.length === 0 ? (
          <div className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/4 p-6 text-sm leading-7 text-slate-300">
            Belum ada data yang cocok dengan filter. Mulai gunakan Jeevana dari{" "}
            <Link className="text-sky-300" href="/chat">
              AI Chat
            </Link>{" "}
            untuk mulai membangun data hidup.
          </div>
        ) : (
          snapshot.entries.map((entry) => {
            const badge = kindBadgeMap[entry.kind];
            return (
              <article
                key={`${entry.kind}-${entry.id}`}
                className="rounded-[1.5rem] border border-white/10 bg-[var(--surface)] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)]"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                  <span
                    className={`rounded-full border px-3 py-1 ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <span>{formatDateTime(entry.occurredAt)}</span>
                  <span className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-[10px]">
                    {entry.source}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {entry.title}
                </h3>
                {entry.subtitle ? (
                  <p className="mt-1 text-sm leading-7 text-slate-300">
                    {entry.subtitle}
                  </p>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
