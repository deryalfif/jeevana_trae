import Link from "next/link";
import { getInsightsSnapshot } from "@/lib/dal/insights";

function getStatusColor(status: string) {
  switch (status) {
    case "excellent":
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
    case "good":
      return "border-sky-400/25 bg-sky-400/10 text-sky-200";
    case "fair":
      return "border-amber-400/25 bg-amber-400/10 text-amber-200";
    default:
      return "border-rose-400/25 bg-rose-400/10 text-rose-200";
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case "excellent":
      return "Excellent";
    case "good":
      return "Good";
    case "fair":
      return "Fair";
    default:
      return "Needs Attention";
  }
}

function getInsightIcon(type: string) {
  switch (type) {
    case "positive":
      return "✓";
    case "warning":
      return "!";
    case "achievement":
      return "★";
    default:
      return "i";
  }
}

function getInsightBorderColor(type: string) {
  switch (type) {
    case "positive":
      return "border-emerald-400/20";
    case "warning":
      return "border-amber-400/20";
    case "achievement":
      return "border-sky-400/20";
    default:
      return "border-white/10";
  }
}

export default async function InsightsPage() {
  const snapshot = await getInsightsSnapshot();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Insights</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Analitik lintas domain untuk membaca kesehatan hidup Anda secara holistik
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Insights menggabungkan data dari finance, activities, habits, dan reminders
          untuk memberikan gambaran lengkap tentang pola hidup Anda.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
          <Link className="button-secondary text-sm" href="/chat">
            Buka AI Chat
          </Link>
        </div>
      </section>

      <section className="panel-card">
        <p className="section-label">Life Balance Score</p>
        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-sky-400/30 bg-sky-400/10">
            <div className="text-center">
              <div className="text-4xl font-bold text-white">{snapshot.lifeBalanceScore.overall}</div>
              <div className="text-xs uppercase tracking-[0.16em] text-sky-300">/ 100</div>
            </div>
          </div>
          <div className="flex-1 space-y-3">
            {snapshot.lifeBalanceScore.breakdown.map((item) => (
              <div key={item.domain} className="flex items-center gap-4">
                <div className="w-24 text-sm text-slate-300">{item.domain}</div>
                <div className="flex-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        item.score >= 70
                          ? "bg-emerald-400"
                          : item.score >= 50
                            ? "bg-sky-400"
                            : item.score >= 30
                              ? "bg-amber-400"
                              : "bg-rose-400"
                      }`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
                <div className="w-12 text-right text-sm font-semibold text-white">{item.score}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {snapshot.domainHealth.map((domain) => (
          <article key={domain.domain} className="panel-card">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="section-label">{domain.domain}</p>
                <h2 className="mt-3 text-2xl font-semibold text-white">{domain.score}/100</h2>
              </div>
              <span
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusColor(domain.status)}`}
              >
                {getStatusLabel(domain.status)}
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-300">{domain.summary}</p>
            <div className="mt-4 space-y-2">
              {domain.metrics.map((metric) => (
                <div key={metric.label} className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">{metric.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{metric.value}</span>
                    <span
                      className={`text-xs ${
                        metric.trend === "up"
                          ? "text-emerald-400"
                          : metric.trend === "down"
                            ? "text-rose-400"
                            : "text-slate-400"
                      }`}
                    >
                      {metric.trend === "up" ? "↑" : metric.trend === "down" ? "↓" : "→"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="panel-card">
        <p className="section-label">Key Insights</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Rekomendasi dan observasi penting
        </h2>
        <div className="mt-6 space-y-3">
          {snapshot.insights.map((insight) => (
            <article
              key={insight.id}
              className={`rounded-[1.25rem] border bg-white/4 p-4 ${getInsightBorderColor(insight.type)}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    insight.type === "positive"
                      ? "bg-emerald-400/20 text-emerald-300"
                      : insight.type === "warning"
                        ? "bg-amber-400/20 text-amber-300"
                        : insight.type === "achievement"
                          ? "bg-sky-400/20 text-sky-300"
                          : "bg-white/10 text-slate-300"
                  }`}
                >
                  {getInsightIcon(insight.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white">{insight.title}</h3>
                    <span className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-xs text-slate-400">
                      {insight.domain}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{insight.description}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <p className="section-label">Summary</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Ringkasan data bulan ini
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Finance</p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Rp {snapshot.summary.totalFinanceThisMonth.toLocaleString("id-ID")}
            </h3>
            <p className="mt-1 text-sm text-slate-300">Total transaksi bulan ini</p>
          </article>
          <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Activities</p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              {snapshot.summary.totalActivitiesThisWeek}
            </h3>
            <p className="mt-1 text-sm text-slate-300">Aktivitas minggu ini</p>
          </article>
          <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Habits</p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              {snapshot.summary.habitCompletionRate}%
            </h3>
            <p className="mt-1 text-sm text-slate-300">Completion rate</p>
          </article>
          <article className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Memories</p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              {snapshot.summary.totalMemories}
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              {snapshot.summary.aiGeneratedMemories} AI-generated
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
