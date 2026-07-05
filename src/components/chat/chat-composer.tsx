"use client";

import { useActionState } from "react";
import { submitChatMessage, type ChatActionState } from "@/app/actions/chat";

const initialState: ChatActionState = {
  status: "idle",
};

const suggestions = [
  "Hari ini jogging 5 km selama 45 menit.",
  "Beli kopi susu 25 ribu.",
  "Project freelance dibayar 2 juta.",
  "Ingatkan saya bayar listrik tanggal 10 jam 9 pagi.",
];

export function ChatComposer() {
  const [state, formAction, pending] = useActionState(
    submitChatMessage,
    initialState,
  );

  return (
    <section className="rounded-[1.75rem] border border-white/10 bg-[var(--surface)] p-6 shadow-[0_24px_80px_rgba(15,23,42,0.24)]">
      <div className="space-y-2">
        <p className="section-label">Composer</p>
        <h2 className="text-2xl font-semibold text-white">
          Ceritakan aktivitas, transaksi, atau reminder Anda
        </h2>
        <p className="text-sm leading-7 text-slate-300">
          Jalur saat ini memprioritaskan ekstraksi OpenAI untuk aktivitas, finansial,
          dan reminder, sambil mengambil memori terkait sebagai konteks. Sistem tetap
          fallback ke parser heuristic bila AI tidak aktif atau responsnya gagal
          divalidasi.
        </p>
      </div>

      <form action={formAction} className="mt-6 space-y-4">
        <textarea
          className="min-h-40 w-full rounded-[1.5rem] border border-white/10 bg-slate-950/40 px-4 py-4 text-base text-slate-100 outline-none transition focus:border-sky-400/60"
          name="message"
          placeholder="Contoh: Hari ini jogging 5 km selama 45 menit."
        />
        <div className="flex flex-wrap gap-2">
          {suggestions.map((item) => (
            <span
              key={item}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300"
            >
              {item}
            </span>
          ))}
        </div>

        {state.message ? (
          <div
            className={
              state.status === "success"
                ? "rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100"
                : "rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
            }
          >
            <p>{state.message}</p>
            {state.assistantReply ? (
              <p className="mt-2 text-slate-100">{state.assistantReply}</p>
            ) : null}
            {state.memoryInsight ? (
              <p className="mt-2 rounded-xl border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-sm text-sky-100">
                {state.memoryInsight}
              </p>
            ) : null}
            {state.detectedIntent ? (
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-300">
                Intent: {state.detectedIntent}
              </p>
            ) : null}
            {state.extractionSource ? (
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-300">
                Sumber: {state.extractionSource} {state.extractionModel ? `(${state.extractionModel})` : ""}
              </p>
            ) : null}
            {state.relatedMemories && state.relatedMemories.length > 0 ? (
              <div className="mt-3 rounded-2xl border border-white/10 bg-slate-950/30 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-300">
                  Memori terkait yang dipakai
                </p>
                <div className="mt-3 space-y-2">
                  {state.relatedMemories.map((memory) => (
                    <div key={memory.id} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                      <p className="text-sm text-slate-100">
                        {memory.title} <span className="text-slate-400">({memory.kind})</span>
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{memory.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <button className="button-primary w-full" type="submit" disabled={pending}>
          {pending ? "Memproses..." : "Kirim ke Jeevana"}
        </button>
      </form>
    </section>
  );
}
