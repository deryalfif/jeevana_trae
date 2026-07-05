import { describe, expect, it } from "vitest";
import { isAdminPath, isProtectedPath } from "./navigation";

describe("navigation guards", () => {
  it("marks app modules as protected", () => {
    expect(isProtectedPath("/chat")).toBe(true);
    expect(isProtectedPath("/finance/monthly")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
  });

  it("marks admin routes correctly", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/users")).toBe(true);
    expect(isAdminPath("/dashboard")).toBe(false);
  });
});
