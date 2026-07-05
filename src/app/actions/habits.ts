"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import {
  createHabit,
  completeHabit,
  archiveHabit,
  restoreHabit,
  updateHabit,
} from "@/lib/dal/habits";

const createHabitSchema = z.object({
  title: z.string().trim().min(1, "Judul habit wajib diisi.").max(200),
  description: z.string().trim().max(500).optional(),
  cadence: z.enum(["daily", "weekly", "monthly"]).optional(),
  targetCount: z.coerce.number().int().positive().optional(),
});

const habitIdSchema = z.object({
  habitId: z.string().uuid("ID habit tidak valid."),
});

const completeHabitSchema = habitIdSchema.extend({
  note: z.string().trim().max(500).optional(),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

function revalidateHabitSurfaces() {
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function createHabitAction(formData: FormData) {
  ensureConfigured();

  const validated = createHabitSchema.parse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    cadence: formData.get("cadence") || undefined,
    targetCount: formData.get("targetCount") || undefined,
  });

  await createHabit({
    title: validated.title,
    description: validated.description,
    cadence: validated.cadence,
    targetCount: validated.targetCount,
  });

  revalidateHabitSurfaces();
}

export async function completeHabitAction(formData: FormData) {
  ensureConfigured();

  const validated = completeHabitSchema.parse({
    habitId: formData.get("habitId"),
    note: formData.get("note") || undefined,
  });

  await completeHabit({
    habitId: validated.habitId,
    note: validated.note,
  });

  revalidateHabitSurfaces();
}

export async function archiveHabitAction(formData: FormData) {
  ensureConfigured();

  const validated = habitIdSchema.parse({
    habitId: formData.get("habitId"),
  });

  await archiveHabit(validated.habitId);
  revalidateHabitSurfaces();
}

export async function restoreHabitAction(formData: FormData) {
  ensureConfigured();

  const validated = habitIdSchema.parse({
    habitId: formData.get("habitId"),
  });

  await restoreHabit(validated.habitId);
  revalidateHabitSurfaces();
}

const editHabitSchema = z.object({
  habitId: z.string().uuid("ID habit tidak valid."),
  title: z.string().trim().min(1, "Judul habit wajib diisi.").max(200),
  description: z.string().trim().max(500).optional(),
  cadence: z.enum(["daily", "weekly", "monthly"]).optional(),
  targetCount: z.coerce.number().int().positive().optional(),
});

export async function editHabitAction(formData: FormData) {
  ensureConfigured();

  const validated = editHabitSchema.parse({
    habitId: formData.get("habitId"),
    title: formData.get("title"),
    description: formData.get("description") || "",
    cadence: formData.get("cadence") || "daily",
    targetCount: formData.get("targetCount") || 1,
  });

  await updateHabit({
    habitId: validated.habitId,
    title: validated.title,
    description: validated.description ?? "",
    cadence: validated.cadence ?? "daily",
    targetCount: validated.targetCount ?? 1,
  });

  revalidateHabitSurfaces();
}
