"use client";

import { useState, useTransition } from "react";
import { editFinanceAction, deleteFinanceAction } from "@/app/actions/finance";

type FinanceEntryActionsProps = {
  entryId: string;
  kind: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  happenedAt: string;
};

export function FinanceEntryActions({
  entryId,
  kind,
  category,
  description,
  amount,
  happenedAt,
}: FinanceEntryActionsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleEdit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await editFinanceAction(formData);
        setIsEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal mengedit transaksi.");
      }
    });
  }

  function handleDelete(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteFinanceAction(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus transaksi.");
      }
    });
  }

  const formattedDate = new Date(happenedAt).toISOString().slice(0, 16);

  if (isEditing) {
    return (
      <form action={handleEdit} className="mt-4 space-y-3 rounded-[1rem] border border-white/10 bg-white/4 p-4">
        <input name="entryId" type="hidden" value={entryId} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Jenis</span>
            <select
              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none"
              name="kind"
              defaultValue={kind}
            >
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Nominal</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none"
              name="amount"
              type="number"
              step="0.01"
              min="0"
              defaultValue={amount}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Deskripsi</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none"
              name="description"
              defaultValue={description}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Kategori</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none"
              name="category"
              defaultValue={category}
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400">Tanggal</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 outline-none"
              name="happenedAt"
              type="datetime-local"
              defaultValue={formattedDate}
            />
          </label>
        </div>
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        <div className="flex gap-2">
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
            onClick={() => setIsEditing(false)}
          >
            Batal
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-3 flex gap-2">
      <form action={handleDelete}>
        <input name="entryId" type="hidden" value={entryId} />
        <div className="flex gap-2">
          <button
            className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
            type="button"
            disabled={isPending}
            onClick={() => setIsEditing(true)}
          >
            Edit
          </button>
          <button
            className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/60 hover:text-rose-300"
            type="submit"
            disabled={isPending}
          >
            {isPending ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </form>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </div>
  );
}
