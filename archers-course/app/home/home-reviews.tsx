"use client";

import { useEffect, useState } from "react";
import type { Review } from "@/data/mock-reviews";
import { loadReviewCatalog, loadMyReviews } from "@/data/reviews.client";
import { filterReviews } from "./feed-state";
import { useHomeSearch } from "./home-feed";
import { ReviewVotes, VotableReviewCard } from "./review-votes";
import styles from "./home.module.css";

export default function HomeReviews({ initialReviews, authorId }: { initialReviews: readonly Review[]; authorId?: string | null }) {
  const { query } = useHomeSearch();
  const [reviews, setReviews] = useState(initialReviews);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const request = authorId ? loadMyReviews(authorId) : loadReviewCatalog();
    request.then((reviews) => {
      if (active) { setReviews(reviews); setLoading(false); }
    }).catch(() => {
      if (active) { setError("Unable to load reviews. Please try again."); setLoading(false); }
    });
    return () => { active = false; };
  }, [attempt, authorId]);

  if (loading) return <p role="status" className={styles.empty}>Loading reviews…</p>;
  if (error) return <div role="alert" className={styles.empty}>
    <p>{error}</p>
    <button type="button" onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>Try again</button>
  </div>;
  const visibleReviews = filterReviews(reviews, query);
  return <ReviewVotes reviews={reviews}>
    <h1 className="sr-only">{authorId ? "My Reviews" : "Home"}</h1>
    {visibleReviews.length ? (
      <ol aria-label="Course reviews" className={styles.reviewList}>
        {visibleReviews.map((review) => <li key={review.id}>
          <VotableReviewCard review={review} />
        </li>)}
      </ol>
    ) : <p role="status" className={styles.empty}>{query.trim() ? "No reviews match your search." : authorId ? "You haven’t written any reviews yet." : "No reviews yet. Be the first to review a course."}</p>}
  </ReviewVotes>;
}
