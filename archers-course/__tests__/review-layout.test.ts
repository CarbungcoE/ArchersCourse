import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReviewCard } from "../app/home/review-card";
import ReviewDetail from "../app/reviews/review-detail";
import { mockReviews } from "../data/mock-reviews";

describe("review previews and full detail", () => {
  const review = { ...mockReviews[0]!, body: "Full paragraph.\n\n" + "Review text ".repeat(150) };
  it("marks feed cards as previews and keeps their open-review link", () => {
    const html = renderToStaticMarkup(createElement(ReviewCard, { review, voted: false }));
    expect(html).toContain("reviewPreview");
    expect(html).not.toContain("reviewFull");
    expect(html).toContain("Read full review:");
  });
  it("shows every character in full detail", () => {
    const html = renderToStaticMarkup(createElement(ReviewDetail, { review }));
    expect(html).toContain("reviewFull");
    expect(html).not.toContain("reviewPreview");
    expect(html).toContain(review.body);
    expect(html).toContain("reviewDetailPage");
    expect(html).not.toContain("Read full review:");
  });
});
