import { describe, expect, it } from "vitest";
import type { Database } from "../utils/supabase/database.types";
import { mapCourseCatalogRow } from "../data/course-catalog";
import { mockCourses } from "../data/mock-courses";

describe("course catalog mapping", () => {
  it("maps course detail fields needed by the review page", () => {
    const row: Database["public"]["Views"]["course_catalog"]["Row"] = {
      id: 8,
      college_id: 1,
      college_name: "College of Computer Studies",
      course_name: "Software Engineering",
      course_code: "CSSWENG",
      course_desc: "Build and test software systems.",
      course_avg_difficulty: 6,
      course_rev_tot: 1,
      is_demo: true,
    };

    expect(mapCourseCatalogRow(row)).toEqual({
      id: "8",
      name: "Software Engineering",
      code: "CSSWENG",
      college: "College of Computer Studies",
      description: "Build and test software systems.",
      reviewCount: 1,
      isDemo: true,
    });
  });

  it("matches the selected demo course codes in the local preview", () => {
    expect(mockCourses.map(({ code, name, reviewCount }) => ({ code, name, reviewCount }))).toEqual([
      { code: "CCICOMP", name: undefined, reviewCount: 10 },
      { code: "CCDSALG", name: undefined, reviewCount: 12 },
      { code: "CCINFOM", name: "Introduction to Database SQL", reviewCount: 1 },
      { code: "CSARCH1", name: "Computer Architecture 1", reviewCount: 0 },
      { code: "CSSWENG", name: "Software Engineering", reviewCount: 1 },
    ]);
  });
});
