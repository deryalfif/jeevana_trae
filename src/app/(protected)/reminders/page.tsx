import Link from "next/link";
import { formatDateTime } from "@/lib/ai/extract";
import { getRemindersSnapshot } from "@/lib/dal/reminders";
import {
  cancelReminderAction,
  completeReminderAction,
  rescheduleReminderAction,
} from "@/app/actions/reminders";

type RemindersPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    status?: string | string[];
    source?: string | string[];
    timing?: string | string[];
  }>;
};

function pickSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "completed":
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
    case "cancelled":
      return "border-slate-400/25 bg-slate-400/10 text-slate-200";
    case "failed":
      return "border-amber-400/25 bg-amber-400/10 text-amber-200";
    case "scheduled":
      return "border-sky-400/25 bg-sky-400/10 text-sky-200";
    default:
      return "border-violet-400/25 bg-violet-400/10 text-violet-200";
  }
}

function formatStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "failed":
      return "Failed";
    case "scheduled":
      return "Scheduled";
    default:
      return "Pending";
  }
}

function toDateTimeLocalValue(value: string) {
  const date = new Date(value);
  const timezoneOffset = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

export default async function RemindersPage({ searchParams }: RemindersPageProps) {
  const resolvedSearchParams = await searchParams;
  const status = pickSingleValue(resolvedSearchParams?.status);
  const source = pickSingleValue(resolvedSearchParams?.source);
  const timing = pickSingleValue(resolvedSearchParams?.timing);

  const snapshot = await getRemindersSnapshot({
    query: pickSingleValue(resolvedSearchParams?.q),
    status:
      status === "pending" ||
      status === "scheduled" ||
      status === "completed" ||
      status === "cancelled" ||
      status === "failed"
        ? status
        : undefined,
    source:
      source === "ai" || source === "manual" || source === "imported" || source === "system"
        ? source
        : undefined,
    timing:
      timing === "all" || timing === "overdue" || timing === "today" || timing === "upcoming"
        ? timing
        : undefined,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Reminders</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Reminder operasional yang bisa diaudit, diselesaikan, dibatalkan, dan dijadwalkan ulang
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Modul ini sekarang membaca data nyata dari tabel `reminders`, sehingga
          reminder yang masuk lewat AI Chat bisa langsung dikelola tanpa menunggu
          dashboard atau cron worker.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/chat">
            Buat reminder lewat chat
          </Link>
          <Link className="button-secondary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="panel-card">
          <p className="section-label">Total</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalReminders}</h2>
          <p className="mt-2 text-sm text-slate-300">Seluruh reminder yang tersimpan.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Active</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.activeReminders}</h2>
          <p className="mt-2 text-sm text-slate-300">Reminder yang masih perlu ditindaklanjuti.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Overdue</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.overdueReminders}</h2>
          <p className="mt-2 text-sm text-slate-300">Reminder aktif yang sudah lewat jatuh tempo.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Due Today</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.dueTodayReminders}</h2>
          <p className="mt-2 text-sm text-slate-300">Reminder aktif yang jatuh tempo hari ini.</p>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Search & Filter</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Fokuskan reminder yang perlu ditangani lebih dulu
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Filter URL dipakai agar hasil reminder mudah diaudit, dibagikan, dan
          konsisten dengan pola modul lain di Jeevana.
        </p>
        <form className="mt-6 grid gap-3 lg:grid-cols-[1.1fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Cari reminder
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="q"
              placeholder="Cari judul, detail, source, atau recurrence"
              defaultValue={snapshot.appliedFilters.query}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Status</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="status"
              defaultValue={snapshot.appliedFilters.status}
            >
              <option value="">Semua status</option>
              <option value="pending">Pending</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Sumber</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="source"
              defaultValue={snapshot.appliedFilters.source}
            >
              <option value="">Semua source</option>
              <option value="ai">ai</option>
              <option value="manual">manual</option>
              <option value="imported">imported</option>
              <option value="system">system</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Timing</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="timing"
              defaultValue={snapshot.appliedFilters.timing}
            >
              <option value="all">Semua timing</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due today</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </label>
          <div className="flex items-end gap-3">
            <button className="button-primary text-sm" type="submit">
              Terapkan
            </button>
            <a className="button-secondary text-sm" href="/reminders">
              Reset
            </a>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Hasil filter: {snapshot.filteredTotal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5">
            Completed: {snapshot.completedReminders}
          </span>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <article className="panel-card">
          <p className="section-label">Upcoming</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Reminder berikutnya</h2>
          <div className="mt-6 space-y-3">
            {snapshot.upcomingReminders.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
                Belum ada reminder aktif yang akan datang.
              </p>
            ) : (
              snapshot.upcomingReminders.map((reminder) => (
                <article
                  key={reminder.id}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                    <span
                      className={`rounded-full border px-2.5 py-1 ${getStatusBadgeClass(reminder.status)}`}
                    >
                      {formatStatusLabel(reminder.status)}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                      {reminder.source}
                    </span>
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{reminder.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">
                    {formatDateTime(reminder.dueAt)}
                  </p>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="panel-card">
          <p className="section-label">Status Mix</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Komposisi status hasil filter</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {snapshot.statusMix.length === 0 ? (
              <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300 sm:col-span-2">
                Belum ada reminder yang cocok dengan filter aktif.
              </p>
            ) : (
              snapshot.statusMix.map((item) => (
                <article
                  key={item.status}
                  className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
                >
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                    {formatStatusLabel(item.status)}
                  </p>
                  <strong className="mt-2 block text-2xl text-white">{item.count}</strong>
                </article>
              ))
            )}
          </div>

          <div className="mt-6 rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Dispatcher Note</p>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Route cron `reminder-dispatch` sudah ada sebagai trigger ringan. Modul ini
              sekarang menutup gap UI operasional agar reminder yang ditulis AI bisa
              benar-benar dikelola sebelum recurring worker penuh dibangun.
            </p>
          </div>
        </article>
      </section>

      <section className="panel-card">
        <p className="section-label">Reminder Queue</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Daftar reminder yang bisa ditindaklanjuti</h2>
        <div className="mt-6 space-y-4">
          {snapshot.recentReminders.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-6">
              <h3 className="text-lg font-semibold text-white">Belum ada reminder yang tampil</h3>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                Buat reminder seperti &quot;ingatkan saya bayar listrik tanggal 10&quot; melalui
                AI Chat untuk mulai mengisi modul ini.
              </p>
              <Link className="button-primary mt-5 inline-flex text-sm" href="/chat">
                Buka AI Chat
              </Link>
            </div>
          ) : (
            snapshot.recentReminders.map((reminder) => (
              <article
                key={reminder.id}
                className="rounded-[1.35rem] border border-white/10 bg-white/4 p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                      <span
                        className={`rounded-full border px-2.5 py-1 ${getStatusBadgeClass(reminder.status)}`}
                      >
                        {formatStatusLabel(reminder.status)}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                        {reminder.source}
                      </span>
                      {reminder.recurrenceRule ? (
                        <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                          recurring
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-white">{reminder.title}</h3>
                    <p className="mt-2 text-sm text-slate-300">
                      Jatuh tempo: {formatDateTime(reminder.dueAt)}
                    </p>
                    {reminder.details ? (
                      <p className="mt-3 text-sm leading-7 text-slate-300">{reminder.details}</p>
                    ) : null}
                    {reminder.completedAt ? (
                      <p className="mt-3 text-sm text-slate-400">
                        Diselesaikan: {formatDateTime(reminder.completedAt)}
                      </p>
                    ) : null}
                  </div>
                  <div className="w-full max-w-sm shrink-0 space-y-3">
                    {(reminder.status === "pending" ||
                      reminder.status === "scheduled" ||
                      reminder.status === "failed") ? (
                      <div className="flex flex-wrap gap-3">
                        <form action={completeReminderAction}>
                          <input type="hidden" name="reminderId" value={reminder.id} />
                          <button className="button-primary text-sm" type="submit">
                            Tandai selesai
                          </button>
                        </form>
                        <form action={cancelReminderAction}>
                          <input type="hidden" name="reminderId" value={reminder.id} />
                          <button className="button-secondary text-sm" type="submit">
                            Batalkan
                          </button>
                        </form>
                      </div>
                    ) : null}

                    <details className="rounded-[1.25rem] border border-white/10 bg-slate-950/30 p-4">
                      <summary className="cursor-pointer text-sm text-sky-300">
                        Jadwalkan ulang
                      </summary>
                      <form action={rescheduleReminderAction} className="mt-4 space-y-3">
                        <input type="hidden" name="reminderId" value={reminder.id} />
                        <label className="block space-y-2">
                          <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
                            Due at
                          </span>
                          <input
                            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
                            name="dueAt"
                            type="datetime-local"
                            defaultValue={toDateTimeLocalValue(reminder.dueAt)}
                          />
                        </label>
                        <button className="button-secondary text-sm" type="submit">
                          Simpan jadwal baru
                        </button>
                      </form>
                    </details>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="panel-card">
        <p className="section-label">Recent Completed</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Reminder yang baru selesai</h2>
        <div className="mt-6 space-y-3">
          {snapshot.recentCompleted.length === 0 ? (
            <p className="rounded-[1.25rem] border border-dashed border-white/15 bg-white/4 p-4 text-sm text-slate-300">
              Belum ada reminder yang ditandai selesai.
            </p>
          ) : (
            snapshot.recentCompleted.map((reminder) => (
              <article
                key={reminder.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                  <span
                    className={`rounded-full border px-2.5 py-1 ${getStatusBadgeClass(reminder.status)}`}
                  >
                    {formatStatusLabel(reminder.status)}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                    {reminder.source}
                  </span>
                </div>
                <h3 className="mt-3 font-semibold text-white">{reminder.title}</h3>
                <p className="mt-2 text-sm text-slate-300">
                  Selesai: {formatDateTime(reminder.completedAt ?? reminder.updatedAt)}
                </p>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
