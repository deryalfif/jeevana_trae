import Link from "next/link";
import { getSettingsSnapshot, getPreferences } from "@/lib/dal/settings";
import { ProfileForm } from "@/components/settings/profile-form";
import { NotificationPreferences } from "@/components/settings/notification-preferences";
import { ExportDataButton } from "@/components/settings/export-data-button";
import { DeleteAccountButton } from "@/components/settings/delete-account-button";

const dataLabels: Record<string, string> = {
  activities: "Aktivitas",
  financeEntries: "Transaksi Keuangan",
  habits: "Habit",
  habitEntries: "Entri Habit",
  reminders: "Reminder",
  memories: "Memori",
  aiEvents: "AI Events",
};

export default async function SettingsPage() {
  const snapshot = await getSettingsSnapshot();
  const preferences = await getPreferences();

  const totalRecords = Object.values(snapshot.dataSummary).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-8 px-6 py-12 md:px-10">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Settings</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
          Pengaturan Akun
        </h1>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Kelola profil, notifikasi, privasi, export data, dan kontrol akun Anda.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button-primary text-sm" href="/dashboard">
            Kembali ke dashboard
          </Link>
        </div>
      </section>

      <ProfileForm
        currentName={snapshot.profile.fullName}
        email={snapshot.profile.email}
      />

      <section className="panel-card">
        <p className="section-label">Data Summary</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Ringkasan Data
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Jumlah total data yang tersimpan di akun Anda ({totalRecords} record).
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {Object.entries(snapshot.dataSummary).map(([key, count]) => (
            <div
              key={key}
              className="rounded-2xl border border-white/10 bg-white/4 p-4"
            >
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">
                {dataLabels[key] ?? key}
              </p>
              <p className="mt-2 text-2xl font-semibold text-white">{count}</p>
            </div>
          ))}
        </div>
      </section>

      <NotificationPreferences initialPreferences={preferences} />

      <section className="panel-card">
        <p className="section-label">Export</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Export Data
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Unduh semua data Anda dalam format JSON. File akan berisi seluruh
          aktivitas, keuangan, habit, reminder, dan memori.
        </p>
        <div className="mt-6">
          <ExportDataButton />
        </div>
      </section>

      <section className="panel-card border-rose-400/15">
        <p className="section-label text-rose-300">Danger Zone</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">
          Hapus Akun
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Tindakan ini akan menghapus secara permanen seluruh data Anda,
          termasuk profil, aktivitas, keuangan, habit, reminder, dan memori.
        </p>
        <div className="mt-6">
          <DeleteAccountButton />
        </div>
      </section>
    </main>
  );
}
