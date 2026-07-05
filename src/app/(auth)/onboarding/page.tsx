import { hasSupabaseConfigured } from "@/lib/env";
import { requireUser } from "@/lib/dal/auth";
import { AuthPanel, AuthTextarea, AuthField } from "@/components/auth/auth-panel";
import { completeOnboarding } from "@/app/actions/auth";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const session = await requireUser();

  if (session?.profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  return (
    <section className="grid gap-6 md:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Onboarding</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
          Sebelum masuk ke aplikasi utama, mari bentuk workspace Jeevana Anda.
        </h1>
        <div className="mt-6 space-y-4 text-slate-300">
          <p>Langkah ini mengaktifkan prinsip AI-first sesuai PRD: percakapan akan diperkaya oleh fokus utama, target, dan konteks personal Anda.</p>
          <ul className="space-y-3 text-sm leading-7">
            <li>1. Tentukan fokus utama yang ingin dibantu Jeevana.</li>
            <li>2. Masukkan target hidup atau kebiasaan yang sedang Anda kejar.</li>
            <li>3. Tambahkan konteks personal yang perlu diingat AI.</li>
          </ul>
          {!hasSupabaseConfigured() ? (
            <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              Supabase belum dikonfigurasi, jadi form ini belum bisa menyimpan data ke backend.
            </p>
          ) : null}
        </div>
      </div>

      <AuthPanel
        title="Personalisasi Workspace"
        description="Data awal ini masuk ke profil, memory center, dan konteks percakapan."
        submitLabel="Selesaikan Onboarding"
        action={completeOnboarding}
      >
        <AuthField
          label="Nama lengkap"
          name="fullName"
          placeholder="Nama yang ingin ditampilkan"
          hint="Dipakai untuk profil, sapaan personal, dan memory context."
        />
        <AuthTextarea
          label="Fokus utama"
          name="focusAreas"
          placeholder={"Daily Activities\nFinance\nHabits"}
          hint="Pisahkan dengan baris baru atau koma."
        />
        <AuthTextarea
          label="Target pribadi"
          name="goalsSummary"
          placeholder={"Menabung Rp1.000.000 per bulan\nOlahraga 3x seminggu"}
          hint="Masukkan target yang ingin dibantu Jeevana sejak awal."
        />
        <AuthTextarea
          label="Konteks personal"
          name="memorySeed"
          placeholder="Saya bekerja sebagai Data Analyst dan sedang belajar Data Science."
          hint="Catatan ini akan disimpan sebagai memory awal untuk AI."
        />
      </AuthPanel>
    </section>
  );
}
