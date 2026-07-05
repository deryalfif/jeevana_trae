import { getCalendarSnapshot } from "@/lib/dal/calendar";

type CalendarPageProps = {
  searchParams?: Promise<{
    year?: string | string[];
    month?: string | string[];
    day?: string | string[];
  }>;
};

function pickSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) return value[0];
  return value;
}

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const resolvedSearchParams = await searchParams;
  const yearStr = pickSingleValue(resolvedSearchParams?.year);
  const monthStr = pickSingleValue(resolvedSearchParams?.month);
  const selectedDate = pickSingleValue(resolvedSearchParams?.day);

  const now = new Date();
  const year = yearStr ? Number(yearStr) : now.getFullYear();
  const month = monthStr ? Number(monthStr) - 1 : now.getMonth();

  const snapshot = await getCalendarSnapshot(year, month, selectedDate);

  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const nextMonth = month === 11 ? 0 : month + 1;
  const nextYear = month === 11 ? year + 1 : year;

  const calendarDays: Array<{
    day: number;
    dateKey: string;
    hasEvents: boolean;
    isToday: boolean;
    isSelected: boolean;
    eventCount: number;
  }> = [];

  for (let i = 0; i < snapshot.firstDayOfWeek; i++) {
    calendarDays.push({
      day: 0,
      dateKey: "",
      hasEvents: false,
      isToday: false,
      isSelected: false,
      eventCount: 0,
    });
  }

  for (let d = 1; d <= snapshot.daysInMonth; d++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayDetail = snapshot.dayDetails.get(dateKey);
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    calendarDays.push({
      day: d,
      dateKey,
      hasEvents: dayDetail != null,
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedDate,
      eventCount: dayDetail?.events.length ?? 0,
    });
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Calendar</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Kalender untuk visualisasi reminder dan aktivitas per tanggal
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Pilih tanggal untuk melihat detail reminder dan aktivitas pada hari
          tersebut. Event ditandai dengan dot pada tanggal di kalender.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-4">
        <article className="panel-card">
          <p className="section-label">Month</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.totalEventsThisMonth}
          </h2>
          <p className="mt-1 text-xs text-slate-400">event bulan ini</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Reminders</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.totalRemindersThisMonth}
          </h2>
          <p className="mt-1 text-xs text-slate-400">reminder</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Activities</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.totalActivitiesThisMonth}
          </h2>
          <p className="mt-1 text-xs text-slate-400">aktivitas</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Days</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {snapshot.daysWithEvents}
          </h2>
          <p className="mt-1 text-xs text-slate-400">hari dengan event</p>
        </article>
      </section>

      <section className="panel-card">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold text-white">{snapshot.monthLabel}</h2>
          <div className="flex gap-2">
            <a
              className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
              href={`/calendar?year=${prevYear}&month=${prevMonth + 1}`}
            >
              ← Prev
            </a>
            <a
              className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
              href={`/calendar?year=${now.getFullYear()}&month=${now.getMonth() + 1}`}
            >
              Today
            </a>
            <a
              className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
              href={`/calendar?year=${nextYear}&month=${nextMonth + 1}`}
            >
              Next →
            </a>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-1">
          {DAY_NAMES.map((name) => (
            <div
              key={name}
              className="py-2 text-center text-xs font-semibold uppercase tracking-[0.16em] text-slate-400"
            >
              {name}
            </div>
          ))}

          {calendarDays.map((cell, index) => {
            if (cell.day === 0) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const href = `/calendar?year=${year}&month=${month + 1}&day=${cell.dateKey}`;

            return (
              <a
                key={cell.dateKey}
                href={href}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition ${
                  cell.isSelected
                    ? "border-sky-400/60 bg-sky-400/15 text-sky-200"
                    : cell.isToday
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                      : "border-white/5 bg-white/2 text-slate-300 hover:border-white/20 hover:bg-white/5"
                }`}
              >
                <span className="font-medium">{cell.day}</span>
                {cell.hasEvents ? (
                  <span className="absolute bottom-1 flex gap-0.5">
                    {cell.eventCount >= 1 && (
                      <span className="h-1 w-1 rounded-full bg-sky-400" />
                    )}
                    {cell.eventCount >= 2 && (
                      <span className="h-1 w-1 rounded-full bg-emerald-400" />
                    )}
                    {cell.eventCount >= 3 && (
                      <span className="h-1 w-1 rounded-full bg-amber-400" />
                    )}
                  </span>
                ) : null}
              </a>
            );
          })}
        </div>
      </section>

      {snapshot.selectedDay ? (
        <section className="panel-card">
          <p className="section-label">Day Detail</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            {snapshot.selectedDay.dateLabel}
          </h2>
          <div className="mt-4 flex gap-3 text-sm text-slate-400">
            <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1">
              {snapshot.selectedDay.reminderCount} reminder
            </span>
            <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1">
              {snapshot.selectedDay.activityCount} aktivitas
            </span>
          </div>
          <div className="mt-6 space-y-3">
            {snapshot.selectedDay.events.map((event) => (
              <article
                key={`${event.kind}-${event.id}`}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4"
              >
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em]">
                  <span
                    className={`rounded-full border px-2.5 py-1 ${
                      event.kind === "reminder"
                        ? "border-amber-400/25 text-amber-300"
                        : "border-sky-400/25 text-sky-300"
                    }`}
                  >
                    {event.kind === "reminder" ? "Reminder" : "Aktivitas"}
                  </span>
                  <span className="text-slate-400">{event.time}</span>
                  <span className="rounded-full border border-white/10 bg-white/4 px-2 py-0.5 text-slate-400">
                    {event.status}
                  </span>
                </div>
                <h3 className="mt-3 font-semibold text-white">{event.title}</h3>
                {event.subtitle ? (
                  <p className="mt-2 text-sm text-slate-300">{event.subtitle}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="panel-card">
          <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-6 text-center">
            <h3 className="text-lg font-semibold text-white">Pilih tanggal</h3>
            <p className="mt-3 text-sm text-slate-300">
              Klik tanggal pada kalender untuk melihat detail reminder dan aktivitas.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
