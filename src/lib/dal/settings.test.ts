import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { mapProfileRow } from "./settings";

describe("mapProfileRow", () => {
  it("memetakan kolom database ke UserProfile dengan benar", () => {
    const row = {
      id: "user-123",
      email: "test@example.com",
      full_name: "Jeevana User",
      onboarding_completed: true,
      onboarding_context: { focus: ["health"] },
      created_at: "2026-01-15T00:00:00.000Z",
      updated_at: "2026-07-01T12:00:00.000Z",
    };

    const profile = mapProfileRow(row);

    expect(profile.id).toBe("user-123");
    expect(profile.email).toBe("test@example.com");
    expect(profile.fullName).toBe("Jeevana User");
    expect(profile.onboardingCompleted).toBe(true);
    expect(profile.onboardingContext).toEqual({ focus: ["health"] });
    expect(profile.createdAt).toBe("2026-01-15T00:00:00.000Z");
    expect(profile.updatedAt).toBe("2026-07-01T12:00:00.000Z");
  });

  it("mengubah null full_name menjadi string kosong", () => {
    const row = {
      id: "user-456",
      email: "anon@example.com",
      full_name: null,
      onboarding_completed: false,
      onboarding_context: null,
      created_at: "2026-07-04T00:00:00.000Z",
      updated_at: "2026-07-04T00:00:00.000Z",
    };

    const profile = mapProfileRow(row);

    expect(profile.fullName).toBe("");
    expect(profile.onboardingCompleted).toBe(false);
    expect(profile.onboardingContext).toBeNull();
  });
});
