import { describe, expect, it } from "vitest";
import type { Database } from "../utils/supabase/database.types";
import { mapReviewCatalogRow } from "../data/review-catalog";
import { mockReviews } from "../data/mock-reviews";

describe("review catalog mapping", () => {
  it("preserves demo display names and identifies seeded demo records", () => {
    const row: Database["public"]["Views"]["review_catalog"]["Row"] = {
      id: 21,
      author_name: "LAST NAME, Firstname M.I",
      author_avatar_url: null,
      author_id: null,
      student_id: "ID 12X",
      course_id: 3,
      course_name: "Data Structures",
      course_type: "Computer Science - General",
      review_title: "Practice before the projects",
      review_body: "The mock review body.",
      review_date: "2026-01-01",
      review_tags: ["#Prof-dependent"],
      review_difficulty: 9,
      review_workload: 8,
      review_upvotes: 1,
      is_demo: true,
    };

    expect(mapReviewCatalogRow(row)).toEqual({
      id: "21",
      courseId: "3",
      author: "LAST NAME, Firstname M.I",
      avatarUrl: null,
      authorId: null,
      studentId: "ID 12X",
      date: "2026-01-01",
      course: "Data Structures",
      title: "Practice before the projects",
      courseType: "Computer Science - General",
      difficulty: 9,
      workload: 8,
      body: "The mock review body.",
      upvotes: 1,
      tags: ["#Prof-dependent"],
      isDemo: true,
    });
  });

  it("keeps only the selected local demo review records and their displayed authors", () => {
    expect(mockReviews).toHaveLength(2);
    expect(mockReviews.every(({ isDemo }) => isDemo)).toBe(true);
    expect(mockReviews.map(({ courseId, author, studentId }) => ({ courseId, author, studentId }))).toEqual([
      { courseId: "CCINFOM", author: "DELA CRUZ, Mika A.", studentId: "ID 124" },
      { courseId: "CSSWENG", author: "VILLANUEVA, Joaquin Sebastian M.", studentId: "ID 124" },
    ]);
  });
});
