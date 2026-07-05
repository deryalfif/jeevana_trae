"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import {
  cancelReminderById,
  completeReminderById,
  rescheduleReminderById,
} from "@/lib/dal/reminders";

const reminderMutationSchema = z.object({
  reminderId: z.string().uuid("ID reminder tidak valid."),
});

const rescheduleReminderSchema = reminderMutationSchema.extend({
  dueAt: z.string().trim().min(1, "Waktu reminder wajib diisi."),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

function revalidateReminderSurfaces() {
  revalidatePath("/reminders");
  revalidatePath("/dashboard");
  revalidatePath("/life-feed");
}

export async function completeReminderAction(formData: FormData) {
  ensureConfigured();

  const validated = reminderMutationSchema.parse({
    reminderId: formData.get("reminderId"),
  });

  await completeReminderById(validated.reminderId);
  revalidateReminderSurfaces();
}

export async function cancelReminderAction(formData: FormData) {
  ensureConfigured();

  const validated = reminderMutationSchema.parse({
    reminderId: formData.get("reminderId"),
  });

  await cancelReminderById(validated.reminderId);
  revalidateReminderSurfaces();
}

export async function rescheduleReminderAction(formData: FormData) {
  ensureConfigured();

  const validated = rescheduleReminderSchema.parse({
    reminderId: formData.get("reminderId"),
    dueAt: formData.get("dueAt"),
  });

  const dueDate = new Date(validated.dueAt);
  if (Number.isNaN(dueDate.getTime())) {
    throw new Error("Format waktu reminder tidak valid.");
  }

  await rescheduleReminderById({
    reminderId: validated.reminderId,
    dueAtIso: dueDate.toISOString(),
  });

  revalidateReminderSurfaces();
}
