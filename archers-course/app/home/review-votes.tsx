"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Review } from "@/data/mock-reviews";
import { loadReviewVotes, saveReviewVote, type ReviewVoteState } from "@/data/review-votes.client";
import { ReviewCard } from "./review-card";
import styles from "./home.module.css";

type VoteContext = {
  states: Record<string, ReviewVoteState>;
  pending: ReadonlySet<string>;
  loading: boolean;
  toggle: (id: string) => Promise<void>;
};
const Votes = createContext<VoteContext | null>(null);

export function ReviewVotes({ reviews, children }: { reviews: readonly Review[]; children: ReactNode }) {
  const ids = [...new Set(reviews.map((review) => review.id))].sort().join(",");
  const [states, setStates] = useState<Record<string, ReviewVoteState>>({});
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const busy = useRef(new Set<string>());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const current = ++generation.current;
    loadReviewVotes(ids ? ids.split(",") : []).then((rows) => {
      if (generation.current !== current) return;
      setStates(Object.fromEntries(rows.map((row) => [String(row.review_id), row])));
      setLoadError(null);
      setLoading(false);
    }).catch(() => {
      if (generation.current !== current) return;
      setLoadError("Unable to load upvotes. Please try again.");
      setLoading(false);
    });
    return () => { generation.current = current + 1; };
  }, [ids, attempt]);

  async function toggle(id: string) {
    const state = states[id];
    if (!state || !state.can_vote || loading || loadError || busy.current.has(id)) return;
    const current = generation.current;
    busy.current.add(id);
    setPending(new Set(busy.current));
    setSaveError(null);
    try {
      const updated = await saveReviewVote(id, !state.voted);
      if (current === generation.current) setStates((value) => ({ ...value, [id]: updated }));
    } catch (error) {
      if (current === generation.current) setSaveError(error instanceof Error ? error.message : "Unable to save your upvote. Please try again.");
    } finally {
      busy.current.delete(id);
      setPending(new Set(busy.current));
    }
  }

  return <Votes.Provider value={{ states, pending, loading: loading || Boolean(loadError), toggle }}>
    {loadError && <div role="alert" className={styles.voteError}>
      <span>{loadError}</span>{" "}
      <button type="button" onClick={() => { setLoadError(null); setLoading(true); setAttempt((value) => value + 1); }}>Retry</button>
    </div>}
    {saveError && <p role="alert" className={styles.voteError}>{saveError}</p>}
    {children}
  </Votes.Provider>;
}

export function VotableReviewCard({ review, linkToReview = true, fullBody = false }: { review: Review; linkToReview?: boolean; fullBody?: boolean }) {
  const votes = useContext(Votes);
  if (!votes) throw new Error("VotableReviewCard requires ReviewVotes.");
  const state = votes.states[review.id];
  return <ReviewCard review={review} linkToReview={linkToReview} fullBody={fullBody}
    voted={state?.voted ?? false} voteCount={state?.upvotes ?? review.upvotes}
    voteDisabled={votes.loading || !state?.can_vote || votes.pending.has(review.id)}
    votePending={votes.pending.has(review.id)}
    voteTitle={state && !state.can_vote ? "You cannot upvote your own review." : undefined}
    onVote={() => void votes.toggle(review.id)} />;
}
