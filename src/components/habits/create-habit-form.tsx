"use client";

import { useState, useTransition } from "react";
import { createHabitAction } from "@/app/actions/habits";

export function CreateHabitForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await createHabitAction(formData);
        setIsOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal membuat habit.");
      }
    });
  }

  if (!isOpen) {
    return (
      <section className="panel-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-label">Create Habit</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Buat habit baru
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Tambahkan kebiasaan baru yang ingin Anda bangun dan pertahankan.
            </p>
          </div>
          <button
            className="button-primary text-sm"
            onClick={() => setIsOpen(true)}
          >
            + Buat Habit
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel-card">
      <p className="section-label">Create Habit</p>
      <h2 className="mt-3 text-2xl font-semibold text-white">
        Buat habit baru
      </h2>
      <form action={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 sm:col-span-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Judul Habit *
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="title"
              placeholder="Contoh: Olahraga pagi"
              required
            />
          </label>
          <label className="block space-y-2 sm:col-span-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Deskripsi (opsional)
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="description"
              placeholder="Deskripsi singkat tentang habit ini"
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Frekuensi
            </span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="cadence"
              defaultValue="daily"
            >
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
            </select>
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Target per hari
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="targetCount"
              type="number"
              min="1"
              defaultValue="1"
            />
          </label>
        </div>
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        <div className="flex gap-3">
          <button
            className="button-primary text-sm"
            type="submit"
            disabled={isPending}
          >
            {isPending ? "Membuat..." : "Buat Habit"}
          </button>
          <button
            className="button-secondary text-sm"
            type="button"
            disabled={isPending}
            onClick={() => setIsOpen(false)}
          >
            Batal
          </button>
        </div>
      </form>
    </section>
  );
}
