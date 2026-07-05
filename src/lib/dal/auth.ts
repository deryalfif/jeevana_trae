import "@/lib/safety/server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AppRole = "user" | "admin" | "super_admin";

export type CurrentSession = {
  user: {
    id: string;
    email: string | null;
  };
  profile: {
    fullName: string | null;
    onboardingCompleted: boolean;
    onboardingStep: number;
    focusAreas: string[];
  } | null;
  roles: AppRole[];
};

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [profileResult, rolesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, onboarding_completed, onboarding_step, focus_areas")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  const roles = (rolesResult.data ?? [])
    .map((item) => item.role as AppRole)
    .filter(Boolean);

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
    },
    profile: profileResult.data
      ? {
          fullName: profileResult.data.full_name,
          onboardingCompleted: profileResult.data.onboarding_completed,
          onboardingStep: profileResult.data.onboarding_step,
          focusAreas: profileResult.data.focus_areas ?? [],
        }
      : null,
    roles,
  };
}

export async function requireUser() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function redirectAuthenticatedUser() {
  const session = await getCurrentSession();

  if (!session) {
    return null;
  }

  if (session.profile?.onboardingCompleted) {
    redirect("/dashboard");
  }

  redirect("/onboarding");
}

export async function requireCompletedOnboarding() {
  const session = await requireUser();

  if (!session.profile?.onboardingCompleted) {
    redirect("/onboarding");
  }

  return session;
}

export async function requireAdminRole() {
  const session = await requireCompletedOnboarding();

  if (!session.roles.includes("admin") && !session.roles.includes("super_admin")) {
    redirect("/dashboard");
  }

  return session;
}
