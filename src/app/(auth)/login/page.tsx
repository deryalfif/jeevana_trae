import Link from "next/link";
import { redirectAuthenticatedUser } from "@/lib/dal/auth";
import { AuthField, AuthPanel } from "@/components/auth/auth-panel";
import { sendMagicLink, signInWithPassword, signInWithGoogle } from "@/app/actions/auth";

export default async function LoginPage() {
  await redirectAuthenticatedUser();

  return (
    <section className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="section-label">Masuk</p>
        <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-white">
          Kembali ke Jeevana dan lanjutkan percakapan hidup Anda.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Login memakai email dan password, Google OAuth, atau magic link tanpa
          password.
        </p>
      </div>

      <div className="space-y-6">
        <AuthPanel
          title="Email & Password"
          description="Masuk ke workspace pribadi dan lanjutkan ke onboarding atau dashboard."
          submitLabel="Masuk"
          action={signInWithPassword}
          footer={
            <>
              Belum punya akun?{" "}
              <Link className="text-sky-300" href="/register">
                Buat akun
              </Link>
            </>
          }
        >
          <AuthField
            label="Email"
            name="email"
            type="email"
            placeholder="nama@contoh.com"
          />
          <AuthField
            label="Password"
            name="password"
            type="password"
            placeholder="Minimal 8 karakter"
          />
          <div className="mt-1 text-right">
            <Link className="text-xs text-sky-300" href="/forgot-password">
              Lupa password?
            </Link>
          </div>
        </AuthPanel>

        <form action={signInWithGoogle}>
          <button
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            type="submit"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Masuk dengan Google
          </button>
        </form>

        <AuthPanel
          title="Magic Link"
          description="Kirim tautan login sekali pakai ke email Anda."
          submitLabel="Kirim Magic Link"
          action={sendMagicLink}
        >
          <AuthField
            label="Email"
            name="email"
            type="email"
            placeholder="nama@contoh.com"
            hint="Gunakan email yang sama dengan akun Jeevana Anda."
          />
        </AuthPanel>
      </div>
    </section>
  );
}
