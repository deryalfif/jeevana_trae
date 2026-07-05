"use client";

import { useTransition, useState } from "react";
import { deleteAccountAction } from "@/app/actions/settings";

export function DeleteAccountButton() {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteAccountAction();
      if (result.status === "error") {
        setError(result.message ?? "Gagal menghapus akun.");
        setConfirming(false);
      }
    });
  }

  if (!confirming) {
    return (
      <div>
        <button
          className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-2 text-sm text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-400/20"
          type="button"
          onClick={() => setConfirming(true)}
        >
          Hapus Akun
        </button>
        {error ? <p className="mt-2 text-sm text-rose-300">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-rose-300">
        Tindakan ini tidak dapat dibatalkan. Semua data Anda akan dihapus permanen.
      </p>
      <div className="flex gap-3">
        <button
          className="rounded-xl border border-rose-400/50 bg-rose-400/20 px-4 py-2 text-sm text-rose-100 transition hover:bg-rose-400/30"
          type="button"
          onClick={handleDelete}
          disabled={isPending}
        >
          {isPending ? "Menghapus..." : "Ya, Hapus Akun Saya"}
        </button>
        <button
          className="button-secondary text-sm"
          type="button"
          onClick={() => setConfirming(false)}
          disabled={isPending}
        >
          Batal
        </button>
      </div>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </div>
  );
}
