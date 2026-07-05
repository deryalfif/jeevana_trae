import { formatDateTime } from "@/lib/ai/extract";
import { getAdminObservabilitySnapshot } from "@/lib/dal/admin";

export default async function AdminPage() {
  const snapshot = await getAdminObservabilitySnapshot();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Admin Observability</p>
        <h1 className="mt-4 max-w-5xl text-4xl font-semibold tracking-tight text-white">
          Control plane awal untuk memantau kesehatan pipeline AI Jeevana
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Panel ini membaca `ai_events` secara langsung untuk membantu audit fallback
          heuristic, error operasional, dan pola intent terbaru tanpa membuka database
          secara manual.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-7">
        <article className="panel-card">
          <p className="section-label">Total Events</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalEvents}</h2>
          <p className="mt-2 text-sm text-slate-300">Semua event AI yang sudah tercatat.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">24 Hours</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.last24HoursEvents}</h2>
          <p className="mt-2 text-sm text-slate-300">Volume event 24 jam terakhir.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Fallback</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.heuristicEventsInSample}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Fallback heuristic di sampel terbaru.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Memory Used</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.eventsWithMemoryInSample}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Event yang memakai memori terkait.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Avg Memories</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.averageRelatedMemories}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Rata-rata memori terkait per event.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Errors</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.failedEvents}</h2>
          <p className="mt-2 text-sm text-slate-300">Event yang tercatat gagal atau error.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Avg Latency</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.averageLatencyMs} ms
          </h2>
          <p className="mt-2 text-sm text-slate-300">Rata-rata latency pada sampel terbaru.</p>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.7fr_0.7fr_1.2fr]">
        <article className="panel-card">
          <p className="section-label">Source Mix</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Komposisi extractor</h2>
          <div className="mt-6 space-y-3">
            {snapshot.sourceBreakdown.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada data source untuk ditampilkan.
              </p>
            ) : (
              snapshot.sourceBreakdown.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <span className="text-sm text-slate-300">{item.label}</span>
                  <strong className="text-lg text-white">{item.count}</strong>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Intent Mix</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Intent dominan</h2>
          <div className="mt-6 space-y-3">
            {snapshot.intentBreakdown.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada event intent yang tercatat.
              </p>
            ) : (
              snapshot.intentBreakdown.map((item) => (
                <div
                  key={item.intent}
                  className="flex items-center justify-between rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <span className="text-sm uppercase tracking-[0.16em] text-slate-300">
                    {item.intent}
                  </span>
                  <strong className="text-lg text-white">{item.count}</strong>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Recent Failures</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Error dan anomaly terbaru</h2>
          <div className="mt-6 space-y-3">
            {snapshot.recentFailures.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada error yang tercatat pada event terbaru.
              </p>
            ) : (
              snapshot.recentFailures.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[1.25rem] border border-rose-400/20 bg-rose-400/8 p-4"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-slate-300">
                    <span>{item.source}</span>
                    <span>{item.status}</span>
                    <span>{formatDateTime(item.createdAt)}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{item.eventType}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-200">
                    {item.errorMessage ?? "Event belum selesai diproses."}
                  </p>
                  {item.inputExcerpt ? (
                    <p className="mt-2 text-sm text-slate-300">{item.inputExcerpt}</p>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="panel-card">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-label">Recent Events</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">Audit trail pipeline AI</h2>
          </div>
          <p className="text-sm text-slate-400">Menampilkan 12 event terbaru dari sampel observability.</p>
        </div>

        <div className="mt-6 space-y-4">
          {snapshot.recentEvents.length === 0 ? (
            <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
              Belum ada `ai_events` yang dapat diaudit.
            </p>
          ) : (
            snapshot.recentEvents.map((item) => (
              <article
                key={item.id}
                className="rounded-[1.35rem] border border-white/10 bg-white/4 p-5"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-slate-400">
                  <span className="rounded-full border border-white/10 px-3 py-1 text-sky-300">
                    {item.source}
                  </span>
                  <span>{item.status}</span>
                  <span>{item.intent}</span>
                  <span>{formatDateTime(item.createdAt)}</span>
                  {item.latencyMs !== null ? <span>{item.latencyMs} ms</span> : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-semibold text-white">{item.eventType}</h3>
                  <span className="text-sm text-slate-400">{item.userLabel}</span>
                  {item.model ? <span className="text-sm text-slate-400">{item.model}</span> : null}
                </div>
                {item.inputExcerpt ? (
                  <p className="mt-3 text-sm leading-7 text-slate-200">{item.inputExcerpt}</p>
                ) : null}
                {item.entitySummary ? (
                  <p className="mt-2 text-sm text-sky-200">{item.entitySummary}</p>
                ) : null}
                {item.memoryInsight ? (
                  <p className="mt-2 text-sm text-emerald-200">{item.memoryInsight}</p>
                ) : null}
                {item.relatedMemoryCount > 0 ? (
                  <span className="mt-2 inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                    {item.relatedMemoryCount} memori terkait
                  </span>
                ) : null}
                {item.errorMessage ? (
                  <p className="mt-2 text-sm text-rose-200">{item.errorMessage}</p>
                ) : null}
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
