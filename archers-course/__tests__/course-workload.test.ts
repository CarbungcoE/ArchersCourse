import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { averageRating } from "../app/courses/course-detail";
import { ReviewCard } from "../app/home/review-card";
import { mockReviews } from "../data/mock-reviews";

describe("course workload and difficulty levels", () => {
  it("averages rated reviews to one decimal and ignores unrated ones", () => {
    expect(averageRating([9, 9, 8])).toBe(8.7);
    expect(averageRating([6, null, undefined, 7])).toBe(6.5);
    expect(averageRating([null, undefined])).toBeNull();
    expect(averageRating([])).toBeNull();
  });

  it("shows a review's workload level only when it was rated", () => {
    const review = mockReviews[0]!;
    expect(renderToStaticMarkup(createElement(ReviewCard, { review: { ...review, workload: 9 }, voted: false })))
      .toContain("Workload Level <strong>9/10</strong>");
    expect(renderToStaticMarkup(createElement(ReviewCard, { review: { ...review, workload: null }, voted: false })))
      .not.toContain("Workload Level");
  });
});
