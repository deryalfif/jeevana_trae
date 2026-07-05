import { expect, test } from "@playwright/test";

test("homepage menampilkan pesan utama Jeevana", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Ceritakan harimu",
  );
  await expect(page.getByRole("link", { name: "Buka AI Chat" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Lihat Dashboard" }),
  ).toBeVisible();
});
