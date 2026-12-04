"use client";

import { useEffect, useState } from "react";
import type { Review } from "@/data/mock-reviews";
import { loadReviewCatalog } from "@/data/reviews.client";
import { filterReviews } from "./feed-state";
import { useHomeSearch } from "./home-feed";
import { ReviewVotes, VotableReviewCard } from "./review-votes";
import styles from "./home.module.css";

export default function HomeReviews({ initialReviews }: { initialReviews: readonly Review[] }) {
  const { query } = useHomeSearch();
  const [reviews, setReviews] = useState(initialReviews);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadReviewCatalog().then((reviews) => {
      if (active) { setReviews(reviews); setLoading(false); }
    }).catch(() => {
      if (active) { setError("Unable to load reviews. Please try again."); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt]);

  if (loading) return <p role="status" className={styles.empty}>Loading reviews…</p>;
  if (error) return <div role="alert" className={styles.empty}>
    <p>{error}</p>
    <button type="button" onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>Try again</button>
  </div>;
  const visibleReviews = filterReviews(reviews, query);
  return <ReviewVotes reviews={reviews}>
    <h1 className="sr-only">Home</h1>
    {visibleReviews.length ? (
      <ol aria-label="Course reviews" className={styles.reviewList}>
        {visibleReviews.map((review) => <li key={review.id}>
          <VotableReviewCard review={review} />
        </li>)}
      </ol>
    ) : <p role="status" className={styles.empty}>{query.trim() ? "No reviews match your search." : "No reviews yet. Be the first to review a course."}</p>}
  </ReviewVotes>;
}
