import "@/lib/safety/server-only";
import { hasSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCompletedOnboarding } from "./auth";

type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  onboarding_completed: boolean;
  onboarding_context: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  onboardingCompleted: boolean;
  onboardingContext: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type DataSummary = {
  activities: number;
  financeEntries: number;
  habits: number;
  habitEntries: number;
  reminders: number;
  memories: number;
  aiEvents: number;
};

export type SettingsSnapshot = {
  profile: UserProfile;
  dataSummary: DataSummary;
};

export async function getSettingsSnapshot(): Promise<SettingsSnapshot> {
  if (!hasSupabaseConfigured()) {
    return emptySettingsSnapshot();
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const [profileResult, activitiesResult, financeResult, habitsResult, entriesResult, remindersResult, memoriesResult, eventsResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, full_name, onboarding_completed, onboarding_context, created_at, updated_at")
        .eq("id", session.user.id)
        .single(),
      supabase
        .from("activity_logs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("finance_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("habits")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("habit_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("reminders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("memories")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
      supabase
        .from("ai_events")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id),
    ]);

  const profileRow = profileResult.data as ProfileRow | null;

  return {
    profile: profileRow
      ? mapProfileRow(profileRow)
      : {
          id: session.user.id,
          email: session.user.email ?? "",
          fullName: "",
          onboardingCompleted: false,
          onboardingContext: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
    dataSummary: {
      activities: activitiesResult.count ?? 0,
      financeEntries: financeResult.count ?? 0,
      habits: habitsResult.count ?? 0,
      habitEntries: entriesResult.count ?? 0,
      reminders: remindersResult.count ?? 0,
      memories: memoriesResult.count ?? 0,
      aiEvents: eventsResult.count ?? 0,
    },
  };
}

export function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name ?? "",
    onboardingCompleted: row.onboarding_completed,
    onboardingContext: row.onboarding_context,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function emptySettingsSnapshot(): SettingsSnapshot {
  return {
    profile: {
      id: "",
      email: "",
      fullName: "",
      onboardingCompleted: false,
      onboardingContext: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    dataSummary: {
      activities: 0,
      financeEntries: 0,
      habits: 0,
      habitEntries: 0,
      reminders: 0,
      memories: 0,
      aiEvents: 0,
    },
  };
}

export async function updateProfile(params: {
  fullName: string;
}) {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: params.fullName })
    .eq("id", session.user.id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function exportUserData(): Promise<Record<string, unknown>> {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const [profileResult, activitiesResult, financeResult, habitsResult, entriesResult, remindersResult, memoriesResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, full_name, onboarding_completed, onboarding_context, created_at")
        .eq("id", session.user.id)
        .single(),
      supabase
        .from("activity_logs")
        .select("*")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false }),
      supabase
        .from("finance_entries")
        .select("*")
        .eq("user_id", session.user.id)
        .order("happened_at", { ascending: false }),
      supabase
        .from("habits")
        .select("*")
        .eq("user_id", session.user.id),
      supabase
        .from("habit_entries")
        .select("*")
        .eq("user_id", session.user.id)
        .order("completed_at", { ascending: false }),
      supabase
        .from("reminders")
        .select("*")
        .eq("user_id", session.user.id)
        .order("due_at", { ascending: false }),
      supabase
        .from("memories")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false }),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: profileResult.data ?? null,
    activities: activitiesResult.data ?? [],
    financeEntries: financeResult.data ?? [],
    habits: habitsResult.data ?? [],
    habitEntries: entriesResult.data ?? [],
    reminders: remindersResult.data ?? [],
    memories: memoriesResult.data ?? [],
  };
}

export async function deleteAccount() {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const tables = [
    "habit_entries",
    "habits",
    "finance_entries",
    "activity_logs",
    "reminders",
    "memories",
    "ai_events",
    "ai_messages",
  ];

  for (const table of tables) {
    await supabase.from(table).delete().eq("user_id", session.user.id);
  }

  await supabase.from("profiles").delete().eq("id", session.user.id);
}

export type PreferenceValue = {
  reminderEnabled: boolean;
  dailySummary: boolean;
  weeklyRecap: boolean;
  aiInsights: boolean;
  lifeFeedActivity: boolean;
  allowMemoryDerivation: boolean;
};

export const defaultPreferences: PreferenceValue = {
  reminderEnabled: true,
  dailySummary: true,
  weeklyRecap: true,
  aiInsights: true,
  lifeFeedActivity: true,
  allowMemoryDerivation: true,
};

export async function getPreferences(): Promise<PreferenceValue> {
  if (!hasSupabaseConfigured()) {
    return defaultPreferences;
  }

  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("user_preferences")
    .select("value")
    .eq("user_id", session.user.id)
    .eq("key", "notifications")
    .single();

  if (error || !data) {
    return defaultPreferences;
  }

  return { ...defaultPreferences, ...(data.value as Partial<PreferenceValue>) };
}

export async function updatePreferences(value: PreferenceValue): Promise<void> {
  const session = await requireCompletedOnboarding();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("user_preferences")
    .upsert(
      {
        user_id: session.user.id,
        key: "notifications",
        value: value,
      },
      { onConflict: "user_id,key" },
    );

  if (error) {
    throw new Error(error.message);
  }
}
