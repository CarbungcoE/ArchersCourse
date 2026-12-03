import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mockReviews } from "../data/mock-reviews";
import { ReviewCard } from "../app/home/review-card";

vi.mock("@/utils/deployment", () => ({ isPagesBuild: true, basePath: "/ArchersCourse" }));

describe("GitHub Pages review navigation", () => {
  it("points both review links and the course link at exported static pages", () => {
    const review = { ...mockReviews[0]!, id: "37", courseId: "11", isDemo: false };
    const markup = renderToStaticMarkup(createElement(ReviewCard, { review, voted: false }));
    expect(markup.match(/href="\/reviews\/view\/?\?id=37"/g)).toHaveLength(2);
    expect(markup).toMatch(/href="\/courses\/view\/?\?id=11"/);
    expect(markup).not.toContain('href="/reviews/37"');
  });
});
