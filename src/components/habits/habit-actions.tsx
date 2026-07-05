"use client";

import { useTransition } from "react";
import {
  completeHabitAction,
  archiveHabitAction,
  restoreHabitAction,
} from "@/app/actions/habits";

type HabitActionsProps = {
  habitId: string;
  isArchived: boolean;
  completionToday: number;
  targetCount: number;
};

export function HabitActions({
  habitId,
  isArchived,
  completionToday,
  targetCount,
}: HabitActionsProps) {
  const [isPending, startTransition] = useTransition();

  function handleComplete() {
    startTransition(async () => {
      await completeHabitAction(new URLSearchParams({ habitId }).toString() as unknown as FormData);
    });
  }

  function handleArchive() {
    startTransition(async () => {
      await archiveHabitAction(new URLSearchParams({ habitId }).toString() as unknown as FormData);
    });
  }

  function handleRestore() {
    startTransition(async () => {
      await restoreHabitAction(new URLSearchParams({ habitId }).toString() as unknown as FormData);
    });
  }

  if (isArchived) {
    return (
      <div className="mt-3 flex gap-2">
        <form action={handleRestore}>
          <input name="habitId" type="hidden" value={habitId} />
          <button
            className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
            type="submit"
            disabled={isPending}
          >
            {isPending ? "..." : "Restore"}
          </button>
        </form>
      </div>
    );
  }

  const isCompletedToday = completionToday >= targetCount;

  return (
    <div className="mt-3 flex gap-2">
      <form action={handleComplete}>
        <input name="habitId" type="hidden" value={habitId} />
        <button
          className={`rounded-xl border px-3 py-1.5 text-xs transition ${
            isCompletedToday
              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
              : "border-white/10 bg-white/4 text-slate-300 hover:border-emerald-400/60 hover:text-emerald-300"
          }`}
          type="submit"
          disabled={isPending}
        >
          {isPending
            ? "..."
            : isCompletedToday
              ? `✓ Selesai (${completionToday}/${targetCount})`
              : "Tandai Selesai"}
        </button>
      </form>
      <form action={handleArchive}>
        <input name="habitId" type="hidden" value={habitId} />
        <button
          className="rounded-xl border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/60 hover:text-rose-300"
          type="submit"
          disabled={isPending}
        >
          Arsipkan
        </button>
      </form>
    </div>
  );
}
