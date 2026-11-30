import { afterEach, describe, expect, it, vi } from "vitest";
import { getReviewByIdentifier } from "../data/reviews.server";

describe("review detail data", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("finds the retained mock review and returns null for an unknown review", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    await expect(getReviewByIdentifier("software-engineering")).resolves.toMatchObject({
      id: "software-engineering",
      courseId: "CSSWENG",
      author: "VILLANUEVA, Joaquin Sebastian M.",
      isDemo: true,
    });
    await expect(getReviewByIdentifier("missing-review")).resolves.toBeNull();
  });
});
