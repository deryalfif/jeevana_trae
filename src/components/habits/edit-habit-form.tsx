"use client";

import { useState, useTransition } from "react";
import { editHabitAction } from "@/app/actions/habits";

type EditHabitFormProps = {
  habitId: string;
  title: string;
  description: string;
  cadence: string;
  targetCount: number;
};

export function EditHabitForm({
  habitId,
  title,
  description,
  cadence,
  targetCount,
}: EditHabitFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await editHabitAction(formData);
        setIsOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memperbarui habit.");
      }
    });
  }

  if (!isOpen) {
    return (
      <button
        className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
        onClick={() => setIsOpen(true)}
      >
        Edit
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4">
      <form action={handleSubmit} className="space-y-4">
        <input name="habitId" type="hidden" value={habitId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 sm:col-span-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Judul Habit *
            </span>
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="title"
              defaultValue={title}
              required
            />
          </label>
          <label className="block space-y-2 sm:col-span-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Deskripsi (opsional)
            </span>
            <textarea
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="description"
              defaultValue={description}
              rows={3}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
              Frekuensi
            </span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
              name="cadence"
              defaultValue={cadence}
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
              defaultValue={targetCount}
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
            {isPending ? "Menyimpan..." : "Simpan"}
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
    </div>
  );
}
