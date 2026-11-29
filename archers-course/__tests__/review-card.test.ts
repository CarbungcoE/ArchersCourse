import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { mockReviews } from "../data/mock-reviews";
import { ReviewCard } from "../app/home/review-card";

describe("ReviewCard course navigation", () => {
  it("links the course title to its course detail page and preserves the demo label", () => {
    const review = mockReviews[0];
    if (!review) throw new Error("Expected a retained demo review.");

    const markup = renderToStaticMarkup(createElement(ReviewCard, { review, voted: false }));

    expect(markup).toContain(`href="/courses/${review.courseId}"`);
    expect(markup).toContain('aria-label="Demo">Demo</span>');
  });
});
