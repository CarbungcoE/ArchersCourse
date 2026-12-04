import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReviewCard } from "../app/home/review-card";
import { mockReviews } from "../data/mock-reviews";

describe("saved upvote display", () => {
  it("uses the saved total without counting the user's saved vote twice", () => {
    const review = { ...mockReviews[0]!, upvotes: 4 };
    const html = renderToStaticMarkup(createElement(ReviewCard, { review, voted: true, voteCount: 4, onVote: () => {} }));
    expect(html).toContain("4 upvotes");
    expect(html).not.toContain("5 upvotes");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Remove upvote from");
  });
  it("disables the button while a save is pending", () => {
    const html = renderToStaticMarkup(createElement(ReviewCard, { review: mockReviews[0]!, voted: false, onVote: () => {}, votePending: true, voteDisabled: true }));
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('disabled=""');
  });
});
