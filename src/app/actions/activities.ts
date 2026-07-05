"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import { updateActivityEntry, deleteActivityEntry } from "@/lib/dal/activities";

const editActivitySchema = z.object({
  entryId: z.string().uuid("ID aktivitas tidak valid."),
  title: z.string().trim().min(1, "Judul wajib diisi."),
  category: z.string().trim().min(1, "Kategori wajib diisi."),
  note: z.string().trim().optional(),
  durationMinutes: z.coerce.number().int().nonnegative().nullable().optional(),
  distanceKm: z.coerce.number().nonnegative().nullable().optional(),
  happenedAt: z.string().trim().min(1, "Tanggal wajib diisi."),
});

const deleteActivitySchema = z.object({
  entryId: z.string().uuid("ID aktivitas tidak valid."),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

function revalidateActivitySurfaces() {
  revalidatePath("/activities");
  revalidatePath("/dashboard");
  revalidatePath("/life-feed");
}

export async function editActivityAction(formData: FormData) {
  ensureConfigured();

  const validated = editActivitySchema.parse({
    entryId: formData.get("entryId"),
    title: formData.get("title"),
    category: formData.get("category"),
    note: formData.get("note") || "",
    durationMinutes: formData.get("durationMinutes") || null,
    distanceKm: formData.get("distanceKm") || null,
    happenedAt: formData.get("happenedAt"),
  });

  const happenedDate = new Date(validated.happenedAt);
  if (Number.isNaN(happenedDate.getTime())) {
    throw new Error("Format tanggal tidak valid.");
  }

  await updateActivityEntry({
    entryId: validated.entryId,
    title: validated.title,
    category: validated.category,
    note: validated.note ?? "",
    durationMinutes: validated.durationMinutes ?? null,
    distanceKm: validated.distanceKm ?? null,
    happenedAtIso: happenedDate.toISOString(),
  });

  revalidateActivitySurfaces();
}

export async function deleteActivityAction(formData: FormData) {
  ensureConfigured();

  const validated = deleteActivitySchema.parse({
    entryId: formData.get("entryId"),
  });

  await deleteActivityEntry(validated.entryId);
  revalidateActivitySurfaces();
}
