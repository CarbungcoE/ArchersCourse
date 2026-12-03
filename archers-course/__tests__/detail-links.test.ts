import { describe, expect, it } from "vitest";
import { courseHref, reviewHref } from "../utils/detail-links";

describe("detail links", () => {
  it("uses dynamic routes for the development/server build", () => {
    expect(reviewHref("37", false)).toBe("/reviews/37");
    expect(courseHref("11", false)).toBe("/courses/11");
  });
  it("uses exported routes with query IDs for GitHub Pages", () => {
    expect(reviewHref("37", true)).toBe("/reviews/view/?id=37");
    expect(courseHref("11", true)).toBe("/courses/view/?id=11");
    expect(courseHref("A&B", true)).toBe("/courses/view/?id=A%26B");
  });
});
