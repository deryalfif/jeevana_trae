"use client";

import { useState, useTransition, useCallback } from "react";
import { updatePreferencesAction } from "@/app/actions/settings";
import type { PreferenceValue } from "@/lib/dal/settings";

type PreferenceToggleProps = {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
};

function PreferenceToggle({
  label,
  description,
  enabled,
  onToggle,
}: PreferenceToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/10 bg-white/4 p-4">
      <div>
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          enabled ? "bg-emerald-400" : "bg-white/20"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg transition-transform ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function NotificationPreferences({
  initialPreferences,
}: {
  initialPreferences: PreferenceValue;
}) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const updatePreference = useCallback(
    (key: keyof PreferenceValue) => {
      const updated = { ...preferences, [key]: !preferences[key] };
      setPreferences(updated);

      const formData = new FormData();
      for (const [k, v] of Object.entries(updated)) {
        formData.set(k, String(v));
      }

      startTransition(async () => {
        await updatePreferencesAction(formData);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      });
    },
    [preferences],
  );

  return (
    <section className="panel-card">
      <p className="section-label">Preferences</p>
      <h2 className="mt-3 text-2xl font-semibold text-white">
        Notifikasi & Privasi
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Atur preferensi notifikasi dan privasi. Pengaturan disimpan di server.
      </p>

      <div className="mt-6 space-y-3">
        <h3 className="text-xs uppercase tracking-[0.16em] text-slate-400">
          Notifikasi
        </h3>
        <PreferenceToggle
          label="Reminder"
          description="Notifikasi saat reminder mendekati jatuh tempo."
          enabled={preferences.reminderEnabled}
          onToggle={() => updatePreference("reminderEnabled")}
        />
        <PreferenceToggle
          label="Daily Summary"
          description="Ringkasan harian aktivitas dan keuangan."
          enabled={preferences.dailySummary}
          onToggle={() => updatePreference("dailySummary")}
        />
        <PreferenceToggle
          label="Weekly Recap"
          description="Rekap mingguan dari semua domain kehidupan."
          enabled={preferences.weeklyRecap}
          onToggle={() => updatePreference("weeklyRecap")}
        />
        <PreferenceToggle
          label="AI Insights"
          description="Insight dan rekomendasi dari AI berdasarkan data Anda."
          enabled={preferences.aiInsights}
          onToggle={() => updatePreference("aiInsights")}
        />
      </div>

      <div className="mt-6 space-y-3">
        <h3 className="text-xs uppercase tracking-[0.16em] text-slate-400">
          Privasi
        </h3>
        <PreferenceToggle
          label="Life Feed Activity"
          description="Tampilkan aktivitas Anda di Life Feed."
          enabled={preferences.lifeFeedActivity}
          onToggle={() => updatePreference("lifeFeedActivity")}
        />
        <PreferenceToggle
          label="Memory Derivation"
          description="Izinkan AI membuat memori baru dari percakapan Anda."
          enabled={preferences.allowMemoryDerivation}
          onToggle={() => updatePreference("allowMemoryDerivation")}
        />
      </div>

      {saved ? (
        <p className="mt-4 text-sm text-emerald-300">
          Preferensi tersimpan.
        </p>
      ) : null}
      {isPending ? (
        <p className="mt-2 text-sm text-slate-400">Menyimpan…</p>
      ) : null}
    </section>
  );
}
