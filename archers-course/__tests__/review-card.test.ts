import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { mockReviews } from "../data/mock-reviews";
import { ReviewViewer } from "../app/home/review-viewer";
import { ReviewCard } from "../app/home/review-card";

describe("ReviewCard course navigation", () => {
  it("links the course title to its course detail page and preserves the demo label", () => {
    const review = mockReviews[0];
    if (!review) throw new Error("Expected a retained demo review.");

    const markup = renderToStaticMarkup(createElement(ReviewCard, { review, voted: false }));

    expect(markup).toContain(`href="/courses/${review.courseId}"`);
    expect(markup).toContain(`href="/reviews/${review.id}"`);
    expect(markup).toContain(`aria-label="Read full review: ${review.title}"`);
    expect(markup).toContain('aria-label="Demo">Demo</span>');
    const anchorContents = [...markup.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((match) => match[1]);
    expect(anchorContents.some((content) => content?.includes("<button"))).toBe(false);
  });

  it("does not link the current review title back to itself on its detail page", () => {
    const review = mockReviews[0];
    if (!review) throw new Error("Expected a retained demo review.");

    const markup = renderToStaticMarkup(createElement(ReviewCard, {
      review,
      voted: false,
      linkToReview: false,
    }));

    expect(markup).not.toContain(`href="/reviews/${review.id}"`);
    expect(markup).toContain(review.title);
  });
});

describe("review actions", () => {
  it.each([
    ["author", false, true], ["reader", false, false], ["reader", true, true], [null, false, false],
  ] as const)("shows delete according to viewer %s and admin role %s", (userId, isAdmin, allowed) => {
    const review = { ...mockReviews[0]!, id: "42", authorId: "author", isDemo: false };
    const card = createElement(ReviewCard, { review, voted: false });
    const html = renderToStaticMarkup(createElement(ReviewViewer.Provider, { value: { userId, isAdmin } }, card));
    expect(html.includes("Edit review")).toBe(userId === "author");
    expect(html.includes("Delete review")).toBe(allowed);
    const dialog = html.match(/<dialog\b[^>]*>([\s\S]*?)<\/dialog>/)?.[1];
    if (allowed) {
      expect(dialog).toContain("This review will be permanently deleted.");
      expect(dialog).not.toContain(review.title);
      expect(dialog).toContain(">Cancel</button>");
    } else {
      expect(dialog).toBeUndefined();
    }
  });
});
