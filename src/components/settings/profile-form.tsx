"use client";

import { useActionState } from "react";
import {
  updateProfileAction,
  type SettingsActionState,
} from "@/app/actions/settings";

type ProfileFormProps = {
  currentName: string;
  email: string;
};

export function ProfileForm({ currentName, email }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState<
    SettingsActionState,
    FormData
  >(updateProfileAction, { status: "idle" });

  return (
    <section className="panel-card">
      <p className="section-label">Profile</p>
      <h2 className="mt-3 text-2xl font-semibold text-white">
        Informasi Profil
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Perbarui nama dan lihat informasi akun Anda.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <label className="block space-y-2">
          <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
            Email
          </span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-400 outline-none"
            value={email}
            disabled
            readOnly
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
            Nama Lengkap
          </span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-400/60"
            name="fullName"
            defaultValue={currentName}
            placeholder="Masukkan nama lengkap"
            required
            maxLength={200}
          />
        </label>

        {state.status === "success" ? (
          <p className="text-sm text-emerald-300">{state.message}</p>
        ) : null}
        {state.status === "error" ? (
          <p className="text-sm text-rose-300">{state.message}</p>
        ) : null}

        <button
          className="button-primary text-sm"
          type="submit"
          disabled={isPending}
        >
          {isPending ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </form>
    </section>
  );
}
