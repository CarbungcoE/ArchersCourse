import { describe, expect, it } from "vitest";
import type { Database } from "../utils/supabase/database.types";
import { mapReviewCatalogRow } from "../data/review-catalog";
import { mockReviews } from "../data/mock-reviews";

describe("review catalog mapping", () => {
  it("preserves demo display names and identifies seeded demo records", () => {
    const row: Database["public"]["Views"]["review_catalog"]["Row"] = {
      id: 21,
      author_name: "LAST NAME, Firstname M.I",
      student_id: "ID 12X",
      course_id: 3,
      course_name: "Data Structures",
      course_type: "Computer Science - General",
      review_title: "Practice before the projects",
      review_body: "The mock review body.",
      review_date: "2026-01-01",
      review_tags: ["#Prof-dependent"],
      review_difficulty: 9,
      review_upvotes: 1,
      is_demo: true,
    };

    expect(mapReviewCatalogRow(row)).toEqual({
      id: "21",
      author: "LAST NAME, Firstname M.I",
      studentId: "ID 12X",
      date: "2026-01-01",
      course: "Data Structures",
      title: "Practice before the projects",
      courseType: "Computer Science - General",
      difficulty: 9,
      body: "The mock review body.",
      upvotes: 1,
      tags: ["#Prof-dependent"],
      isDemo: true,
    });
  });

  it("keeps local fallback fixtures explicitly marked as demo data", () => {
    expect(mockReviews).toHaveLength(6);
    expect(mockReviews.every(({ isDemo }) => isDemo)).toBe(true);
  });
});
