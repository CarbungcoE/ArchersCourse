import { afterEach, describe, expect, it, vi } from "vitest";
import { getCourseByIdentifier } from "../data/course-catalog.server";
import { getReviewsForCourse } from "../data/reviews.server";

describe("course detail data", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("resolves selected mock courses and their retained reviews by code", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    const course = await getCourseByIdentifier("CCINFOM");
    expect(course).toMatchObject({
      id: "CCINFOM",
      name: "Introduction to Database SQL",
      code: "CCINFOM",
    });

    const reviews = await getReviewsForCourse(course?.id ?? "");
    expect(reviews.map(({ author, studentId, isDemo }) => ({ author, studentId, isDemo }))).toEqual([
      { author: "DELA CRUZ, Mika A.", studentId: "ID 124", isDemo: true },
    ]);

    const architecture = await getCourseByIdentifier("CSARCH1");
    expect(architecture?.name).toBe("Computer Architecture 1");
    expect(await getReviewsForCourse(architecture?.id ?? "")).toEqual([]);
  });
});
