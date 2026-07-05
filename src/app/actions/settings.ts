"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import { updateProfile, exportUserData, deleteAccount, updatePreferences, type PreferenceValue } from "@/lib/dal/settings";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi.").max(200),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

export type SettingsActionState = {
  status: "idle" | "error" | "success";
  message?: string;
};

export async function updateProfileAction(
  _previousState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  ensureConfigured();

  const validated = updateProfileSchema.safeParse({
    fullName: formData.get("fullName"),
  });

  if (!validated.success) {
    return {
      status: "error",
      message: validated.error.flatten().fieldErrors.fullName?.[0] ?? "Validasi gagal.",
    };
  }

  try {
    await updateProfile({ fullName: validated.data.fullName });
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Gagal memperbarui profil.",
    };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");

  return { status: "success", message: "Profil berhasil diperbarui." };
}

export async function exportDataAction(): Promise<Record<string, unknown>> {
  ensureConfigured();
  return exportUserData();
}

export async function exportLifeLogsAction(): Promise<Record<string, unknown>> {
  ensureConfigured();
  const { exportLifeLogsByDomain } = await import("@/lib/dal/life-logs");
  return exportLifeLogsByDomain();
}

export async function deleteAccountAction(): Promise<SettingsActionState> {
  ensureConfigured();

  try {
    await deleteAccount();
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Gagal menghapus akun.",
    };
  }

  revalidatePath("/");
  redirect("/");
}

export async function updatePreferencesAction(formData: FormData) {
  ensureConfigured();

  const value: PreferenceValue = {
    reminderEnabled: formData.get("reminderEnabled") === "true",
    dailySummary: formData.get("dailySummary") === "true",
    weeklyRecap: formData.get("weeklyRecap") === "true",
    aiInsights: formData.get("aiInsights") === "true",
    lifeFeedActivity: formData.get("lifeFeedActivity") === "true",
    allowMemoryDerivation: formData.get("allowMemoryDerivation") === "true",
  };

  await updatePreferences(value);
  revalidatePath("/settings");
}
