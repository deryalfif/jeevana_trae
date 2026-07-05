import { z } from "zod";

export const emailPasswordSchema = z.object({
  email: z.email("Masukkan email yang valid."),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(72, "Password terlalu panjang."),
});

export const magicLinkSchema = z.object({
  email: z.email("Masukkan email yang valid."),
});

export const onboardingSchema = z.object({
  fullName: z.string().min(2, "Nama lengkap minimal 2 karakter."),
  focusAreas: z.string().min(2, "Isi minimal satu fokus utama."),
  goalsSummary: z.string().min(2, "Isi minimal satu target pribadi."),
  memorySeed: z.string().min(2, "Isi minimal satu konteks penting tentang diri Anda."),
});

export function parseMultilineList(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 6);
}
