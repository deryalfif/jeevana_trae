import Link from "next/link";
import { AuthField, AuthPanel } from "@/components/auth/auth-panel";
import { resetPassword } from "@/app/actions/auth";

export default function ResetPasswordPage() {
  return (
    <section className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Password Baru</p>
        <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-white">
          Atur password baru untuk akun Anda.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Masukkan password baru Anda di bawah ini. Pastikan password minimal 8
          karakter dan cukup kuat untuk melindungi akun Anda.
        </p>
      </div>

      <div className="space-y-6">
        <AuthPanel
          title="Set Password Baru"
          description="Masukkan dan konfirmasi password baru Anda."
          submitLabel="Simpan Password"
          action={resetPassword}
          footer={
            <>
              <Link className="text-sky-300" href="/login">
                Kembali ke login
              </Link>
            </>
          }
        >
          <AuthField
            label="Password Baru"
            name="password"
            type="password"
            placeholder="Minimal 8 karakter"
          />
          <AuthField
            label="Konfirmasi Password"
            name="confirmPassword"
            type="password"
            placeholder="Ulangi password baru"
          />
        </AuthPanel>
      </div>
    </section>
  );
}
