import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteReview, loadMyReviews, loadReviewCatalog } from "../data/reviews.client";

const { createClient, from } = vi.hoisted(() => ({ createClient: vi.fn(), from: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));
beforeEach(() => { vi.resetAllMocks(); createClient.mockReturnValue({ from }); });

describe("live home reviews", () => {
  it("loads database reviews in newest-first order, including real authors", async () => {
    const row = { id: 40, course_id: 11, author_name: "Miguel Padilla", student_id: "", course_name: "SQL", course_type: "Core", review_title: "New review", review_body: "My saved review", review_date: "2026-11-30", review_tags: [], review_difficulty: 5, review_upvotes: 0, is_demo: false };
    const order = vi.fn().mockReturnValueOnce({ order: vi.fn().mockResolvedValue({ data: [row], error: null }) });
    from.mockReturnValue({ select: () => ({ order }) });
    const reviews = await loadReviewCatalog();
    expect(from).toHaveBeenCalledWith("review_catalog");
    expect(order).toHaveBeenCalledWith("review_date", { ascending: false });
    expect(reviews[0]).toMatchObject({ id: "40", author: "Miguel Padilla", body: "My saved review", isDemo: false });
  });
  it("returns an empty feed when the database has no reviews", async () => {
    from.mockReturnValue({ select: () => ({ order: () => ({ order: async () => ({ data: [], error: null }) }) }) });
    expect(await loadReviewCatalog()).toEqual([]);
  });
  it("reports database failures rather than substituting demo reviews", async () => {
    from.mockReturnValue({ select: () => ({ order: () => ({ order: async () => ({ data: null, error: { message: "Offline" } }) }) }) });
    await expect(loadReviewCatalog()).rejects.toThrow("Unable to load reviews");
  });
});

it("filters My Reviews by author before fetching a page", async () => {
  const query = { eq: vi.fn(), order: vi.fn(), range: vi.fn() };
  query.eq.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.range.mockResolvedValue({ data: [], error: null });
  from.mockReturnValue({ select: () => query });
  expect(await loadMyReviews("signed-in-id")).toEqual([]);
  expect(query.eq).toHaveBeenCalledWith("author_id", "signed-in-id");
  expect(query.range).toHaveBeenCalledWith(0, 99);
});

it("reports a deletion blocked by database permissions", async () => {
  const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
  from.mockReturnValue({ delete: () => ({ eq: () => ({ select: () => ({ maybeSingle }) }) }) });
  await expect(deleteReview("42")).rejects.toThrow("Unable to delete");
});
