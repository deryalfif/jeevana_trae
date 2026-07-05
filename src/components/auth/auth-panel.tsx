"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import type { AuthActionState } from "@/app/actions/auth";

const initialAuthActionState: AuthActionState = {
  status: "idle",
};

type AuthPanelProps = {
  title: string;
  description: string;
  submitLabel: string;
  action: (
    state: AuthActionState,
    formData: FormData,
  ) => Promise<AuthActionState>;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPanel({
  title,
  description,
  submitLabel,
  action,
  children,
  footer,
}: AuthPanelProps) {
  const [state, formAction, pending] = useActionState(
    action,
    initialAuthActionState,
  );

  return (
    <section className="rounded-[1.75rem] border border-white/10 bg-[var(--surface)] p-6 shadow-[0_24px_80px_rgba(15,23,42,0.24)]">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold text-white">{title}</h2>
        <p className="text-sm leading-7 text-slate-300">{description}</p>
      </div>

      <form action={formAction} className="mt-6 space-y-4">
        {children}

        {state.fieldErrors ? (
          <ul className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {Object.values(state.fieldErrors)
              .flat()
              .map((error) => (
                <li key={error}>{error}</li>
              ))}
          </ul>
        ) : null}

        {state.message ? (
          <p
            className={
              state.status === "success"
                ? "rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
                : "rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            }
          >
            {state.message}
          </p>
        ) : null}

        <button className="button-primary w-full" type="submit" disabled={pending}>
          {pending ? "Memproses..." : submitLabel}
        </button>
      </form>

      {footer ? <div className="mt-4 text-sm text-slate-400">{footer}</div> : null}
    </section>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  placeholder: string;
  hint?: string;
};

export function AuthField({
  label,
  name,
  type = "text",
  placeholder,
  hint,
}: FieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <input
        className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400/60"
        name={name}
        type={type}
        placeholder={placeholder}
      />
      {hint ? <span className="block text-xs text-slate-400">{hint}</span> : null}
    </label>
  );
}

type TextareaProps = {
  label: string;
  name: string;
  placeholder: string;
  hint: string;
};

export function AuthTextarea({
  label,
  name,
  placeholder,
  hint,
}: TextareaProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        className="min-h-28 w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400/60"
        name={name}
        placeholder={placeholder}
      />
      <span className="block text-xs text-slate-400">{hint}</span>
    </label>
  );
}
