import Link from "next/link";
import { formatDateTime } from "@/lib/ai/extract";
import { getHabitsSnapshot } from "@/lib/dal/habits";
import { HabitActions } from "@/components/habits/habit-actions";
import { CreateHabitForm } from "@/components/habits/create-habit-form";
import { EditHabitForm } from "@/components/habits/edit-habit-form";

function formatCadence(cadence: string) {
  switch (cadence) {
    case "daily":
      return "Harian";
    case "weekly":
      return "Mingguan";
    case "monthly":
      return "Bulanan";
    default:
      return cadence;
  }
}

function getStreakBadgeClass(streak: number) {
  if (streak >= 30) return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  if (streak >= 7) return "border-sky-400/25 bg-sky-400/10 text-sky-200";
  if (streak >= 3) return "border-amber-400/25 bg-amber-400/10 text-amber-200";
  return "border-white/10 bg-white/4 text-slate-300";
}

export default async function HabitsPage() {
  const snapshot = await getHabitsSnapshot();

  const activeHabits = snapshot.habits.filter((h) => h.status === "active");
  const archivedHabits = snapshot.habits.filter((h) => h.status === "archived");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Habits</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white">
          Modul kebiasaan untuk membangun, melacak, dan mempertahankan rutinitas harian
        </h1>
        <p className="mt-4 max-w-4xl text-lg leading-8 text-slate-300">
          Buat habit baru, tandai selesai setiap hari, dan pantau streak Anda. Data disimpan
          di Supabase dan bisa diaudit dari dashboard.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <article className="panel-card">
          <p className="section-label">Total</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.totalHabits}</h2>
          <p className="mt-2 text-sm text-slate-300">Semua habit tercatat.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Active</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.activeHabits}</h2>
          <p className="mt-2 text-sm text-slate-300">Habit yang sedang aktif.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">Done Today</p>
          <h2 className="mt-3 text-3xl font-semibold text-emerald-300">
            {snapshot.completedToday}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Habit selesai hari ini.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">This Week</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.totalCompletionsThisWeek}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Total penyelesaian minggu ini.</p>
        </article>
        <article className="panel-card">
          <p className="section-label">This Month</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {snapshot.totalCompletionsThisMonth}
          </h2>
          <p className="mt-2 text-sm text-slate-300">Total penyelesaian bulan ini.</p>
        </article>
      </section>

      <CreateHabitForm />

      <section className="panel-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-label">Active Habits</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Habit yang sedang Anda jalankan
            </h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300">
            {activeHabits.length} aktif
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {activeHabits.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-white/15 bg-white/4 p-6">
              <h3 className="text-lg font-semibold text-white">Belum ada habit aktif</h3>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                Buat habit baru di atas untuk mulai membangun rutinitas harian Anda.
              </p>
            </div>
          ) : (
            activeHabits.map((habit) => (
              <article
                key={habit.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em]">
                      <span className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-slate-300">
                        {formatCadence(habit.cadence)}
                      </span>
                      {habit.currentStreak > 0 ? (
                        <span
                          className={`rounded-full border px-2.5 py-1 ${getStreakBadgeClass(habit.currentStreak)}`}
                        >
                          🔥 {habit.currentStreak} hari streak
                        </span>
                      ) : null}
                      {habit.completionToday >= habit.targetCount ? (
                        <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-emerald-200">
                          Selesai hari ini
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-white">{habit.title}</h3>
                    {habit.description ? (
                      <p className="mt-2 text-sm text-slate-300">{habit.description}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-400">
                      <span>
                        Target: {habit.targetCount}x per {formatCadence(habit.cadence)}
                      </span>
                      <span>Hari ini: {habit.completionToday}x</span>
                      <span>Total: {habit.totalCompletions}x</span>
                      {habit.longestStreak > 0 ? (
                        <span>Longest streak: {habit.longestStreak} hari</span>
                      ) : null}
                      {habit.lastCompletedAt ? (
                        <span>Terakhir: {formatDateTime(habit.lastCompletedAt)}</span>
                      ) : null}
                    </div>
                    <HabitActions
                      habitId={habit.id}
                      isArchived={false}
                      completionToday={habit.completionToday}
                      targetCount={habit.targetCount}
                    />
                    <EditHabitForm
                      habitId={habit.id}
                      title={habit.title}
                      description={habit.description}
                      cadence={habit.cadence}
                      targetCount={habit.targetCount}
                    />
                  </div>
                  <div className="shrink-0 text-left lg:text-right">
                    <div className="text-3xl font-semibold text-white">
                      {habit.currentStreak}
                    </div>
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                      Streak
                    </p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {archivedHabits.length > 0 ? (
        <section className="panel-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="section-label">Archived</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">
                Habit yang sudah diarsipkan
              </h2>
            </div>
            <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-sm text-slate-300">
              {archivedHabits.length} arsip
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {archivedHabits.map((habit) => (
              <article
                key={habit.id}
                className="rounded-[1.25rem] border border-white/10 bg-white/4 p-4 opacity-70"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h3 className="font-semibold text-white">{habit.title}</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {formatCadence(habit.cadence)} • Total {habit.totalCompletions}x •
                      Longest streak {habit.longestStreak} hari
                    </p>
                  </div>
                  <HabitActions
                    habitId={habit.id}
                    isArchived={true}
                    completionToday={0}
                    targetCount={1}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
