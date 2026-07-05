import Link from "next/link";
import { appNav, marketingNav } from "@/lib/navigation";
import { hasCoreIntegrationsConfigured } from "@/lib/env";

export default function Home() {
  const integrationsReady = hasCoreIntegrationsConfigured();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-6 py-12 md:px-10 md:py-16">
      <section className="grid gap-10 rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.24),transparent_35%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(15,23,42,0.78))] p-8 shadow-[0_24px_80px_rgba(15,23,42,0.35)] md:grid-cols-[1.3fr_0.9fr] md:p-12">
        <div className="space-y-6">
          <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-4 py-1 text-sm text-sky-200">
            Jeevana • AI-first Life Operating System
          </span>
          <div className="space-y-4">
            <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white md:text-6xl">
              Ceritakan harimu, Jeevana akan mengurus sisanya.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              Fondasi awal ini menyiapkan chat AI, dashboard kehidupan,
              observability Vercel, dan hardening deployment untuk membawa
              spesifikasi PRD ke aplikasi web production-ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="button-primary" href="/chat">
              Buka AI Chat
            </Link>
            <Link className="button-secondary" href="/dashboard">
              Lihat Dashboard
            </Link>
            <Link className="button-secondary" href="/login">
              Masuk
            </Link>
            <Link className="button-secondary" href="/register">
              Daftar
            </Link>
          </div>
          <div className="grid gap-4 pt-4 md:grid-cols-3">
            <article className="metric-card">
              <span className="metric-label">MVP</span>
              <strong>5 fitur inti</strong>
              <p>Logging, finance, reminder, summary, dan chat AI.</p>
            </article>
            <article className="metric-card">
              <span className="metric-label">Stack</span>
              <strong>Next.js + Vercel</strong>
              <p>Siap untuk preview deploy, analytics, dan serverless routes.</p>
            </article>
            <article className="metric-card">
              <span className="metric-label">Status</span>
              <strong>{integrationsReady ? "Env inti siap" : "Perlu isi env"}</strong>
              <p>Supabase, OpenAI, dan database akan diaktifkan setelah env diisi.</p>
            </article>
          </div>
        </div>

        <aside className="rounded-[1.75rem] border border-white/10 bg-white/6 p-6 backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
            Deployment Readiness
          </p>
          <div className="mt-6 space-y-4">
            <div className="status-row">
              <span>Vercel config</span>
              <strong>Siap</strong>
            </div>
            <div className="status-row">
              <span>Analytics & monitoring</span>
              <strong>Aktif</strong>
            </div>
            <div className="status-row">
              <span>Proxy auth guard</span>
              <strong>Aktif</strong>
            </div>
            <div className="status-row">
              <span>CI + test gates</span>
              <strong>Aktif</strong>
            </div>
          </div>
        </aside>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="panel-card">
          <p className="section-label">Rute Inti</p>
          <h2 className="section-title">Area utama yang sudah disiapkan</h2>
          <div className="mt-6 space-y-3">
            {marketingNav.map((item) => (
              <Link key={item.href} href={item.href} className="nav-card">
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
                <span>{item.href}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <p className="section-label">Operasional</p>
          <h2 className="section-title">Modul yang mengikuti sprint berikutnya</h2>
          <div className="mt-6 space-y-3">
            {appNav.map((item) => (
              <Link key={item.href} href={item.href} className="nav-card">
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
                <span>{item.href}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
