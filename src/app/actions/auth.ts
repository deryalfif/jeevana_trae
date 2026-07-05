"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasSupabaseConfigured } from "@/lib/env";
import { parseMultilineList, emailPasswordSchema, magicLinkSchema, onboardingSchema } from "@/lib/auth/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

function configErrorState(): AuthActionState {
  return {
    status: "error",
    message:
      "Supabase belum dikonfigurasi. Isi variabel environment terlebih dahulu.",
  };
}

export async function signInWithPassword(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const validated = emailPasswordSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      status: "error",
      fieldErrors: validated.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(validated.data);

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .maybeSingle();

  revalidatePath("/");
  redirect(profile?.onboarding_completed ? "/dashboard" : "/onboarding");
}

export async function signUpWithPassword(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const validated = emailPasswordSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      status: "error",
      fieldErrors: validated.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: validated.data.email,
    password: validated.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  revalidatePath("/");

  if (data.session) {
    redirect("/onboarding");
  }

  return {
    status: "success",
    message:
      "Akun berhasil dibuat. Cek email Anda untuk verifikasi sebelum melanjutkan.",
  };
}

export async function sendMagicLink(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const validated = magicLinkSchema.safeParse({
    email: formData.get("email"),
  });

  if (!validated.success) {
    return {
      status: "error",
      fieldErrors: validated.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({
    email: validated.data.email,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  return {
    status: "success",
    message: "Magic link sudah dikirim. Cek inbox email Anda.",
  };
}

export async function completeOnboarding(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const validated = onboardingSchema.safeParse({
    fullName: formData.get("fullName"),
    focusAreas: formData.get("focusAreas"),
    goalsSummary: formData.get("goalsSummary"),
    memorySeed: formData.get("memorySeed"),
  });

  if (!validated.success) {
    return {
      status: "error",
      fieldErrors: validated.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message: "Sesi tidak ditemukan. Silakan login ulang.",
    };
  }

  const focusAreas = parseMultilineList(validated.data.focusAreas);
  const goalsSummary = parseMultilineList(validated.data.goalsSummary);
  const memorySeed = validated.data.memorySeed.trim();

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    email: user.email ?? null,
    full_name: validated.data.fullName.trim(),
    focus_areas: focusAreas,
    goals_summary: goalsSummary,
    memory_seed: memorySeed,
    onboarding_step: 5,
    onboarding_completed: true,
  });

  if (profileError) {
    return {
      status: "error",
      message: profileError.message,
    };
  }

  const { error: memoryError } = await supabase.from("memories").insert({
    user_id: user.id,
    title: "Konteks onboarding",
    content: memorySeed,
    kind: "profile",
    source: "manual",
    is_pinned: true,
  });

  if (memoryError && !memoryError.message.toLowerCase().includes("duplicate")) {
    return {
      status: "error",
      message: memoryError.message,
    };
  }

  revalidatePath("/");
  redirect("/dashboard");
}

export async function signOut() {
  if (hasSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/");
  redirect("/");
}

export async function sendPasswordReset(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const validated = magicLinkSchema.safeParse({
    email: formData.get("email"),
  });

  if (!validated.success) {
    return {
      status: "error",
      fieldErrors: validated.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(validated.data.email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  return {
    status: "success",
    message: "Link reset password sudah dikirim. Cek email Anda.",
  };
}

export async function resetPassword(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseConfigured()) {
    return configErrorState();
  }

  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");

  if (typeof password !== "string" || password.length < 8) {
    return {
      status: "error",
      message: "Password minimal 8 karakter.",
    };
  }

  if (password !== confirmPassword) {
    return {
      status: "error",
      message: "Konfirmasi password tidak cocok.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  revalidatePath("/");
  redirect("/dashboard");
}

export async function signInWithGoogle() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${appUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.url) {
    redirect(data.url);
  }
}
