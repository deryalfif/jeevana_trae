"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabaseConfigured } from "@/lib/env";
import { updateFinanceEntry, deleteFinanceEntry, upsertBudget, deleteBudget } from "@/lib/dal/finance";

const editFinanceSchema = z.object({
  entryId: z.string().uuid("ID transaksi tidak valid."),
  kind: z.enum(["income", "expense"], {
    message: "Jenis harus income atau expense.",
  }),
  category: z.string().trim().min(1, "Kategori wajib diisi."),
  description: z.string().trim().min(1, "Deskripsi wajib diisi."),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0."),
  happenedAt: z.string().trim().min(1, "Tanggal wajib diisi."),
});

const deleteFinanceSchema = z.object({
  entryId: z.string().uuid("ID transaksi tidak valid."),
});

function ensureConfigured() {
  if (!hasSupabaseConfigured()) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
}

function revalidateFinanceSurfaces() {
  revalidatePath("/finance");
  revalidatePath("/dashboard");
  revalidatePath("/life-feed");
}

export async function editFinanceAction(formData: FormData) {
  ensureConfigured();

  const validated = editFinanceSchema.parse({
    entryId: formData.get("entryId"),
    kind: formData.get("kind"),
    category: formData.get("category"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    happenedAt: formData.get("happenedAt"),
  });

  const happenedDate = new Date(validated.happenedAt);
  if (Number.isNaN(happenedDate.getTime())) {
    throw new Error("Format tanggal tidak valid.");
  }

  await updateFinanceEntry({
    entryId: validated.entryId,
    kind: validated.kind,
    category: validated.category,
    description: validated.description,
    amount: validated.amount,
    happenedAtIso: happenedDate.toISOString(),
  });

  revalidateFinanceSurfaces();
}

export async function deleteFinanceAction(formData: FormData) {
  ensureConfigured();

  const validated = deleteFinanceSchema.parse({
    entryId: formData.get("entryId"),
  });

  await deleteFinanceEntry(validated.entryId);
  revalidateFinanceSurfaces();
}

export async function upsertBudgetAction(formData: FormData) {
  ensureConfigured();

  const category = String(formData.get("category") ?? "").trim();
  const monthStart = String(formData.get("monthStart") ?? "").trim();
  const targetAmount = Number(formData.get("targetAmount") ?? 0);

  if (!category) {
    throw new Error("Kategori wajib diisi.");
  }
  if (!monthStart) {
    throw new Error("Bulan wajib diisi.");
  }
  if (targetAmount < 0) {
    throw new Error("Target budget tidak boleh negatif.");
  }

  await upsertBudget({
    category,
    monthStartIso: monthStart,
    targetAmount,
  });

  revalidateFinanceSurfaces();
}

export async function deleteBudgetAction(formData: FormData) {
  ensureConfigured();

  const budgetId = String(formData.get("budgetId") ?? "").trim();
  if (!budgetId) {
    throw new Error("ID budget wajib diisi.");
  }

  await deleteBudget(budgetId);
  revalidateFinanceSurfaces();
}
