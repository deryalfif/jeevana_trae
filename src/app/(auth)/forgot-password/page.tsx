import Link from "next/link";
import { redirectAuthenticatedUser } from "@/lib/dal/auth";
import { AuthField, AuthPanel } from "@/components/auth/auth-panel";
import { sendPasswordReset } from "@/app/actions/auth";

export default async function ForgotPasswordPage() {
  await redirectAuthenticatedUser();

  return (
    <section className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Lupa Password</p>
        <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-white">
          Reset password akun Jeevana Anda.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Masukkan email yang terdaftar dan kami akan mengirimkan link untuk
          mengatur ulang password Anda. Link akan kedaluwarsa dalam 1 jam.
        </p>
      </div>

      <div className="space-y-6">
        <AuthPanel
          title="Reset Password"
          description="Kirim link reset password ke email Anda."
          submitLabel="Kirim Link Reset"
          action={sendPasswordReset}
          footer={
            <>
              Ingat password?{" "}
              <Link className="text-sky-300" href="/login">
                Kembali ke login
              </Link>
            </>
          }
        >
          <AuthField
            label="Email"
            name="email"
            type="email"
            placeholder="nama@contoh.com"
            hint="Gunakan email yang terdaftar di akun Jeevana Anda."
          />
        </AuthPanel>
      </div>
    </section>
  );
}
