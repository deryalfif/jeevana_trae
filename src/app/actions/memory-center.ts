"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import {
  archiveMemoryById,
  deleteMemoryById,
  restoreMemoryById,
  setMemoryPinnedState,
  updateMemoryById,
} from "@/lib/dal/memory-center";

const memoryMutationSchema = z.object({
  memoryId: z.string().uuid("ID memori tidak valid."),
});

const updateMemorySchema = memoryMutationSchema.extend({
  title: z.string().trim().min(1, "Judul memori wajib diisi.").max(120),
  content: z.string().trim().min(1, "Konten memori wajib diisi.").max(2000),
  kind: z.string().trim().min(1, "Jenis memori wajib diisi.").max(40),
  relevanceScore: z.coerce.number().min(0).max(1),
});

const pinMemorySchema = memoryMutationSchema.extend({
  isPinned: z.enum(["true", "false"]),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

function revalidateMemorySurfaces() {
  revalidatePath("/memory-center");
  revalidatePath("/chat");
}

export async function updateMemoryAction(formData: FormData) {
  ensureConfigured();

  const validated = updateMemorySchema.parse({
    memoryId: formData.get("memoryId"),
    title: formData.get("title"),
    content: formData.get("content"),
    kind: formData.get("kind"),
    relevanceScore: formData.get("relevanceScore"),
  });

  await updateMemoryById({
    memoryId: validated.memoryId,
    title: validated.title,
    content: validated.content,
    kind: validated.kind.toLowerCase(),
    relevanceScore: validated.relevanceScore,
  });

  revalidateMemorySurfaces();
}

export async function setMemoryPinnedAction(formData: FormData) {
  ensureConfigured();

  const validated = pinMemorySchema.parse({
    memoryId: formData.get("memoryId"),
    isPinned: formData.get("isPinned"),
  });

  await setMemoryPinnedState({
    memoryId: validated.memoryId,
    isPinned: validated.isPinned === "true",
  });

  revalidateMemorySurfaces();
}

export async function archiveMemoryAction(formData: FormData) {
  ensureConfigured();

  const validated = memoryMutationSchema.parse({
    memoryId: formData.get("memoryId"),
  });

  await archiveMemoryById(validated.memoryId);
  revalidateMemorySurfaces();
}

export async function restoreMemoryAction(formData: FormData) {
  ensureConfigured();

  const validated = memoryMutationSchema.parse({
    memoryId: formData.get("memoryId"),
  });

  await restoreMemoryById(validated.memoryId);
  revalidateMemorySurfaces();
}

export async function deleteMemoryAction(formData: FormData) {
  ensureConfigured();

  const validated = memoryMutationSchema.parse({
    memoryId: formData.get("memoryId"),
  });

  await deleteMemoryById(validated.memoryId);
  revalidateMemorySurfaces();
}
