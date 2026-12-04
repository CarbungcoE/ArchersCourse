import { beforeEach, describe, expect, it, vi } from "vitest";
import { databaseReviewId, loadReviewVotes, saveReviewVote } from "../data/review-votes.client";
const { createClient, rpc } = vi.hoisted(() => ({ createClient: vi.fn(), rpc: vi.fn() }));
vi.mock("@/utils/supabase/client", () => ({ createClient }));
const state = { review_id: 37, upvotes: 4, voted: true, can_vote: true };
beforeEach(() => { vi.resetAllMocks(); createClient.mockReturnValue({ rpc }); });

describe("saved review votes", () => {
  it("accepts database IDs and skips mock or unsafe IDs", () => {
    expect(databaseReviewId("37")).toBe(37);
    for (const id of ["mock", "0", "-1", "1.5", "9007199254740992"]) expect(databaseReviewId(id)).toBeNull();
  });
  it("loads saved counts and the current user's votes in one batch", async () => {
    rpc.mockResolvedValue({ data: [state], error: null });
    expect(await loadReviewVotes(["37", "37", "mock"])).toEqual([state]);
    expect(rpc).toHaveBeenCalledWith("get_review_vote_states", { p_review_ids: [37] });
  });
  it("does not request votes for local mock reviews", async () => {
    expect(await loadReviewVotes(["mock"])).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("sends the desired saved state and returns the authoritative count", async () => {
    rpc.mockResolvedValue({ data: [state], error: null });
    expect(await saveReviewVote("37", true)).toEqual(state);
    expect(rpc).toHaveBeenCalledWith("set_review_vote", { p_review_id: 37, p_upvoted: true });
    const removed = { ...state, upvotes: 3, voted: false };
    rpc.mockResolvedValue({ data: [removed], error: null });
    expect(await saveReviewVote("37", false)).toEqual(removed);
    expect(rpc).toHaveBeenLastCalledWith("set_review_vote", { p_review_id: 37, p_upvoted: false });
  });
  it("reports failed reads, writes and missing result rows", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "offline" } });
    await expect(loadReviewVotes(["37"])).rejects.toThrow("Unable to load");
    await expect(saveReviewVote("37", true)).rejects.toThrow("Unable to save");
    rpc.mockResolvedValue({ data: [], error: null });
    await expect(saveReviewVote("37", true)).rejects.toThrow("Unable to save");
  });
  it("reports rejected self-votes or signed-out requests", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    await expect(saveReviewVote("37", true)).rejects.toThrow("cannot upvote your own");
  });
});
