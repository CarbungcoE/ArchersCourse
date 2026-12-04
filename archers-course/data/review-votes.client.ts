import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/utils/supabase/database.types";

export type ReviewVoteState = Database["public"]["Functions"]["get_review_vote_states"]["Returns"][number];

export function databaseReviewId(id: string): number | null {
  const value = Number(id);
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(value) ? value : null;
}

export async function loadReviewVotes(ids: readonly string[]): Promise<ReviewVoteState[]> {
  const reviewIds = [...new Set(ids.map(databaseReviewId).filter((id): id is number => id !== null))];
  if (!reviewIds.length) return [];
  const supabase = createClient();
  if (!supabase) throw new Error("Upvotes are unavailable. Please try again later.");
  const { data, error } = await supabase.rpc("get_review_vote_states", { p_review_ids: reviewIds });
  if (error || !data) throw new Error("Unable to load upvotes. Please try again.");
  return data;
}

export async function saveReviewVote(id: string, upvoted: boolean): Promise<ReviewVoteState> {
  const reviewId = databaseReviewId(id);
  if (reviewId === null) throw new Error("This review is unavailable for voting.");
  const supabase = createClient();
  if (!supabase) throw new Error("Upvotes are unavailable. Please try again later.");
  const { data, error } = await supabase.rpc("set_review_vote", { p_review_id: reviewId, p_upvoted: upvoted });
  if (error?.code === "42501") throw new Error("Sign in to upvote another user's review. You cannot upvote your own review.");
  const state = data?.[0];
  if (error || !state || state.review_id !== reviewId) throw new Error("Unable to save your upvote. Please try again.");
  return state;
}
